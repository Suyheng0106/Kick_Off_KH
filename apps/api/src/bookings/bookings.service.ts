import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

const ONE_HOUR_MS = 60 * 60 * 1000;
const HOLD_DURATION_MS = 10 * 60 * 1000; // 10-minute payment hold
const CANCEL_DEADLINE_MS = 2 * ONE_HOUR_MS; // Confirmed bookings must cancel >= 2h before kickoff
const DEPOSIT_RATE = 0.3; // 30% deposit
const MAX_BOOKING_HOURS = 4;
const CAMBODIA_OFFSET = '+07:00';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Creates a PENDING booking with a 10-minute payment hold.
   * Prices are always calculated on the server from pitch.pricePerHour (never trusted from client).
   */
  async create(userId: string, dto: CreateBookingDto, now: Date = new Date()) {
    const startAt = new Date(dto.startAt);
    const endAt = new Date(dto.endAt);

    this.assertValidTimeRange(startAt, endAt, now);

    const pitch = await this.prisma.pitch.findUnique({
      where: { id: dto.pitchId },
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

    this.assertWithinVenueHours(
      startAt,
      endAt,
      pitch.venue.openTime,
      pitch.venue.closeTime,
    );

    // Application-level overlap check (in Step 4.2 we also enforce this at the PostgreSQL level
    // with an EXCLUDE USING gist constraint to eliminate concurrent race conditions!)
    const overlapping = await this.prisma.booking.findFirst({
      where: {
        pitchId: dto.pitchId,
        startAt: { lt: endAt },
        endAt: { gt: startAt },
        OR: [
          { status: BookingStatus.CONFIRMED },
          { status: BookingStatus.PENDING, holdExpiresAt: { gt: now } },
        ],
      },
      select: { id: true },
    });

    if (overlapping) {
      throw new ConflictException('This slot was just booked');
    }

    const durationHours = (endAt.getTime() - startAt.getTime()) / ONE_HOUR_MS;
    const totalPrice = Number(
      (Number(pitch.pricePerHour) * durationHours).toFixed(2),
    );
    const depositAmount = Number((totalPrice * DEPOSIT_RATE).toFixed(2));
    const holdExpiresAt = new Date(now.getTime() + HOLD_DURATION_MS);

    return this.prisma.booking.create({
      data: {
        pitchId: pitch.id,
        userId,
        startAt,
        endAt,
        totalPrice,
        depositAmount,
        status: BookingStatus.PENDING,
        holdExpiresAt,
      },
      include: {
        pitch: {
          include: {
            venue: {
              select: { id: true, name: true, district: true, address: true },
            },
          },
        },
        payment: true,
      },
    });
  }

  /** Lists the logged-in player's upcoming or past bookings. */
  findMine(
    userId: string,
    scope: 'upcoming' | 'past' = 'upcoming',
    now: Date = new Date(),
  ) {
    const isUpcoming = scope === 'upcoming';

    return this.prisma.booking.findMany({
      where: isUpcoming
        ? {
            userId,
            endAt: { gte: now },
            status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
          }
        : {
            userId,
            OR: [
              { endAt: { lt: now } },
              {
                status: {
                  in: [
                    BookingStatus.CANCELLED,
                    BookingStatus.COMPLETED,
                    BookingStatus.NO_SHOW,
                    BookingStatus.EXPIRED,
                  ],
                },
              },
            ],
          },
      include: {
        pitch: {
          include: {
            venue: {
              select: { id: true, name: true, district: true, address: true },
            },
          },
        },
        payment: true,
      },
      orderBy: { startAt: isUpcoming ? 'asc' : 'desc' },
    });
  }

  /** Cancels a player's own PENDING or CONFIRMED booking (respecting the 2h deadline for confirmed). */
  async cancel(userId: string, bookingId: string, now: Date = new Date()) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new ForbiddenException('You do not own this booking');
    }

    if (
      booking.status !== BookingStatus.PENDING &&
      booking.status !== BookingStatus.CONFIRMED
    ) {
      throw new BadRequestException(
        `Cannot cancel a booking with status ${booking.status}`,
      );
    }

    // Confirmed bookings cannot be cancelled within 2 hours of kickoff
    if (
      booking.status === BookingStatus.CONFIRMED &&
      booking.startAt.getTime() - now.getTime() < CANCEL_DEADLINE_MS
    ) {
      throw new BadRequestException(
        'Confirmed bookings must be cancelled at least 2 hours before start time',
      );
    }

    return this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: BookingStatus.CANCELLED },
      include: {
        pitch: {
          include: {
            venue: { select: { id: true, name: true, district: true } },
          },
        },
        payment: true,
      },
    });
  }

  private assertValidTimeRange(startAt: Date, endAt: Date, now: Date) {
    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
      throw new BadRequestException('Invalid startAt or endAt timestamp');
    }

    if (startAt >= endAt) {
      throw new BadRequestException('startAt must be earlier than endAt');
    }

    if (startAt <= now) {
      throw new BadRequestException('Cannot book a time slot in the past');
    }

    const durationMs = endAt.getTime() - startAt.getTime();
    if (durationMs % ONE_HOUR_MS !== 0) {
      throw new BadRequestException('Bookings must be in whole 1-hour blocks');
    }

    const hours = durationMs / ONE_HOUR_MS;
    if (hours < 1 || hours > MAX_BOOKING_HOURS) {
      throw new BadRequestException(
        `Booking duration must be between 1 and ${MAX_BOOKING_HOURS} hours`,
      );
    }
  }

  /** Ensures the booking stays inside the venue's Cambodia-time (UTC+7) open/close hours. */
  private assertWithinVenueHours(
    startAt: Date,
    endAt: Date,
    openTime: string,
    closeTime: string,
  ) {
    const cambodiaDate = this.toCambodiaDateString(startAt);
    const dayOpen = new Date(`${cambodiaDate}T${openTime}:00${CAMBODIA_OFFSET}`);
    const dayClose = new Date(
      `${cambodiaDate}T${closeTime}:00${CAMBODIA_OFFSET}`,
    );

    if (startAt < dayOpen || endAt > dayClose) {
      throw new BadRequestException(
        `Booking must be within venue hours (${openTime} - ${closeTime} Cambodia time)`,
      );
    }
  }

  private toCambodiaDateString(date: Date): string {
    const shifted = new Date(date.getTime() + 7 * ONE_HOUR_MS);
    const y = shifted.getUTCFullYear();
    const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
    const d = String(shifted.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
