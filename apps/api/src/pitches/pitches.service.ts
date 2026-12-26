import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePitchDto } from './dto/create-pitch.dto';
import { UpdatePitchDto } from './dto/update-pitch.dto';

@Injectable()
export class PitchesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Adds a pitch to a venue after confirming the caller owns that venue. */
  async create(ownerId: string, venueId: string, dto: CreatePitchDto) {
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

    return this.prisma.pitch.create({
      data: {
        venueId,
        name: dto.name.trim(),
        type: dto.type,
        pricePerHour: dto.pricePerHour,
      },
    });
  }

  /** Updates pitch details or toggles `isActive` (soft deactivation). */
  async update(ownerId: string, pitchId: string, dto: UpdatePitchDto) {
    const pitch = await this.prisma.pitch.findUnique({
      where: { id: pitchId },
      include: {
        venue: { select: { ownerId: true } },
      },
    });

    if (!pitch) {
      throw new NotFoundException('Pitch not found');
    }

    if (pitch.venue.ownerId !== ownerId) {
      throw new ForbiddenException('You do not own this pitch');
    }

    return this.prisma.pitch.update({
      where: { id: pitchId },
      data: {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.type !== undefined && { type: dto.type }),
        ...(dto.pricePerHour !== undefined && {
          pricePerHour: dto.pricePerHour,
        }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });
  }
}
