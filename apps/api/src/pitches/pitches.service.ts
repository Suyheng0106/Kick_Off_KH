import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePitchDto } from './dto/create-pitch.dto';
import { UpdatePitchDto } from './dto/update-pitch.dto';

const CAMBODIA_OFFSET = '+07:00';
const ONE_HOUR_MS = 60 * 60 * 1000;

export type SlotStatus = 'AVAILABLE' | 'BOOKED' | 'HELD' | 'PAST';

export interface AvailabilitySlot {
  startTime: string;
  endTime: string;
  startAt: string;
  endAt: string;
  status: SlotStatus;
  isAvailable: boolean;
}

@Injectable()
export class PitchesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Returns 1-hour time slots for a pitch on a given Cambodia date (`YYYY-MM-DD`),
   * marking each slot as AVAILABLE, BOOKED, HELD (active 10-min hold), or PAST.
   */
  async getAvailability(pitchId: string, date: string, now: Date = new Date()) {
    this.assertValidCalendarDate(date);

    const pitch = await this.prisma.pitch.findUnique({
      where: { id: pitchId },
      include: {
        venue: {
          select: {
            id: true,
            name: true,
            openTime: true,
            closeTime: true,
          },
        },
      },
    });

    if (!pitch || !pitch.isActive) {
      throw new NotFoundException('Pitch not found');
    }

    const dayOpen = new Date(`${date}T${pitch.venue.openTime}:00${CAMBODIA_OFFSET}`);
    const dayClose = new Date(`${date}T${pitch.venue.closeTime}:00${CAMBODIA_OFFSET}`);

    // Fetch only bookings that overlap this venue's open hours and actively block slots
    const blockingBookings = await this.prisma.booking.findMany({
      where: {
        pitchId,
        startAt: { lt: dayClose },
        endAt: { gt: dayOpen },
        OR: [
          { status: BookingStatus.CONFIRMED },
          {
            status: BookingStatus.PENDING,
            holdExpiresAt: { gt: now },
          },
        ],
      },
      select: {
        startAt: true,
        endAt: true,
        status: true,
      },
    });

    const slots: AvailabilitySlot[] = [];
    for (
      let slotStartMs = dayOpen.getTime();
      slotStartMs + ONE_HOUR_MS <= dayClose.getTime();
      slotStartMs += ONE_HOUR_MS
    ) {
      const slotStart = new Date(slotStartMs);
      const slotEnd = new Date(slotStartMs + ONE_HOUR_MS);

      // Half-open overlap check [slotStart, slotEnd) vs [booking.startAt, booking.endAt)
      // Strict < and > ensure back-to-back slots (e.g. 19:00-20:00 and 20:00-21:00) do NOT conflict
      const overlapping = blockingBookings.find(
        (b) => slotStart < b.endAt && slotEnd > b.startAt,
      );

      let status: SlotStatus = 'AVAILABLE';
      if (overlapping) {
        status =
          overlapping.status === BookingStatus.CONFIRMED ? 'BOOKED' : 'HELD';
      } else if (slotStart <= now) {
        status = 'PAST';
      }

      slots.push({
        startTime: this.formatCambodiaTime(slotStart),
        endTime: this.formatCambodiaTime(slotEnd),
        startAt: slotStart.toISOString(),
        endAt: slotEnd.toISOString(),
        status,
        isAvailable: status === 'AVAILABLE',
      });
    }

    return {
      pitchId: pitch.id,
      pitchName: pitch.name,
      venueId: pitch.venue.id,
      venueName: pitch.venue.name,
      pricePerHour: pitch.pricePerHour,
      date,
      timezone: 'Asia/Phnom_Penh',
      slots,
    };
  }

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

  /** Rejects impossible calendar dates like "2026-02-31" that JS Date would silently roll over. */
  private assertValidCalendarDate(date: string) {
    const [year, month, day] = date.split('-').map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() !== month - 1 ||
      parsed.getUTCDate() !== day
    ) {
      throw new BadRequestException('Invalid calendar date');
    }
  }

  /** Formats a Date as zero-padded "HH:mm" in Cambodia time (UTC+7). */
  private formatCambodiaTime(date: Date): string {
    const cambodiaMs = date.getTime() + 7 * ONE_HOUR_MS;
    const shifted = new Date(cambodiaMs);
    const hours = String(shifted.getUTCHours()).padStart(2, '0');
    const minutes = String(shifted.getUTCMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }
}
