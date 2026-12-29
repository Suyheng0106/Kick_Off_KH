import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UploadsService } from '../uploads/uploads.service';
import { CreateVenueDto } from './dto/create-venue.dto';
import { QueryVenuesDto } from './dto/query-venues.dto';
import { UpdateVenueDto } from './dto/update-venue.dto';

@Injectable()
export class VenuesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadsService: UploadsService,
  ) {}

  /** Public venue search: filters by optional district and search keyword `q`. */
  findAll(query: QueryVenuesDto) {
    const where: Prisma.VenueWhereInput = {};

    if (query.district?.trim()) {
      where.district = {
        equals: query.district.trim(),
        mode: 'insensitive',
      };
    }

    if (query.q?.trim()) {
      const keyword = query.q.trim();
      where.OR = [
        { name: { contains: keyword, mode: 'insensitive' } },
        { address: { contains: keyword, mode: 'insensitive' } },
      ];
    }

    return this.prisma.venue.findMany({
      where,
      include: {
        photos: true,
        // Public list only exposes active pitches
        pitches: {
          where: { isActive: true },
          orderBy: { pricePerHour: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Public venue details with photos and active pitches. */
  async findOne(id: string) {
    const venue = await this.prisma.venue.findUnique({
      where: { id },
      include: {
        photos: true,
        pitches: {
          where: { isActive: true },
          orderBy: { name: 'asc' },
        },
      },
    });

    if (!venue) {
      throw new NotFoundException('Venue not found');
    }

    return venue;
  }

  /** Lists all venues belonging to the logged-in owner (including inactive pitches). */
  findByOwner(ownerId: string) {
    return this.prisma.venue.findMany({
      where: { ownerId },
      include: {
        photos: true,
        pitches: { orderBy: { name: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Creates a new venue owned by `ownerId`. */
  create(ownerId: string, dto: CreateVenueDto) {
    this.assertValidHours(dto.openTime, dto.closeTime);

    return this.prisma.venue.create({
      data: {
        ownerId,
        name: dto.name.trim(),
        address: dto.address.trim(),
        district: dto.district.trim(),
        openTime: dto.openTime,
        closeTime: dto.closeTime,
      },
      include: {
        photos: true,
        pitches: true,
      },
    });
  }

  /** Updates a venue after verifying the logged-in owner actually owns it. */
  async update(ownerId: string, venueId: string, dto: UpdateVenueDto) {
    const venue = await this.prisma.venue.findUnique({
      where: { id: venueId },
    });

    if (!venue) {
      throw new NotFoundException('Venue not found');
    }

    // Resource-level authorization: prevent one owner from editing another owner's venue
    if (venue.ownerId !== ownerId) {
      throw new ForbiddenException('You do not own this venue');
    }

    const nextOpenTime = dto.openTime ?? venue.openTime;
    const nextCloseTime = dto.closeTime ?? venue.closeTime;
    this.assertValidHours(nextOpenTime, nextCloseTime);

    return this.prisma.venue.update({
      where: { id: venueId },
      data: {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.address !== undefined && { address: dto.address.trim() }),
        ...(dto.district !== undefined && { district: dto.district.trim() }),
        ...(dto.openTime !== undefined && { openTime: dto.openTime }),
        ...(dto.closeTime !== undefined && { closeTime: dto.closeTime }),
      },
      include: {
        photos: true,
        pitches: true,
      },
    });
  }

  /**
   * Uploads a venue photo to Cloudinary and saves the URL in VenuePhoto.
   * Ownership is verified BEFORE uploading so unauthorized users cannot waste storage.
   */
  async addPhoto(ownerId: string, venueId: string, fileBuffer: Buffer) {
    const venue = await this.prisma.venue.findUnique({
      where: { id: venueId },
      select: { id: true, ownerId: true },
    });

    if (!venue) {
      throw new NotFoundException('Venue not found');
    }

    if (venue.ownerId !== ownerId) {
      throw new ForbiddenException('You do not own this venue');
    }

    const url = await this.uploadsService.uploadVenuePhoto(fileBuffer);

    return this.prisma.venuePhoto.create({
      data: {
        venueId,
        url,
      },
    });
  }

  private assertValidHours(openTime: string, closeTime: string) {
    // Lexicographical comparison works for zero-padded 24h "HH:mm" strings (e.g. "06:00" < "22:00")
    if (openTime >= closeTime) {
      throw new BadRequestException('openTime must be earlier than closeTime');
    }
  }
}
