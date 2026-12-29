import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { BookingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BookingsService } from './bookings.service';

describe('BookingsService', () => {
  let service: BookingsService;
  let prisma: {
    pitch: { findUnique: jest.Mock };
    booking: {
      findFirst: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
  };

  const samplePitch = {
    id: '11111111-1111-4111-8111-111111111101',
    pricePerHour: '20.00',
    isActive: true,
    venue: {
      id: 'venue-1',
      name: 'Toul Kork Arena',
      openTime: '06:00',
      closeTime: '22:00',
    },
  };

  beforeEach(async () => {
    prisma = {
      pitch: { findUnique: jest.fn() },
      booking: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<BookingsService>(BookingsService);
  });

  it('creates a PENDING booking with server-calculated price, 30% deposit, and 10-min hold', async () => {
    prisma.pitch.findUnique.mockResolvedValue(samplePitch);
    prisma.booking.findFirst.mockResolvedValue(null);
    prisma.booking.create.mockImplementation(async ({ data }) => ({
      id: 'booking-1',
      ...data,
    }));

    const now = new Date('2026-12-30T10:00:00+07:00');
    const result = await service.create(
      'player-1',
      {
        pitchId: samplePitch.id,
        // 19:00 - 21:00 Cambodia time (2 hours @ $20/hr = $40 total, $12 deposit)
        startAt: '2026-12-30T12:00:00.000Z',
        endAt: '2026-12-30T14:00:00.000Z',
      },
      now,
    );

    expect(result.status).toBe(BookingStatus.PENDING);
    expect(result.totalPrice).toBe(40);
    expect(result.depositAmount).toBe(12);
    expect(result.holdExpiresAt.getTime() - now.getTime()).toBe(10 * 60 * 1000);
  });

  it('throws ConflictException when slot overlaps an active booking', async () => {
    prisma.pitch.findUnique.mockResolvedValue(samplePitch);
    prisma.booking.findFirst.mockResolvedValue({ id: 'existing-booking' });

    const now = new Date('2026-12-30T10:00:00+07:00');
    await expect(
      service.create(
        'player-1',
        {
          pitchId: samplePitch.id,
          startAt: '2026-12-30T12:00:00.000Z',
          endAt: '2026-12-30T13:00:00.000Z',
        },
        now,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects bookings outside venue opening hours', async () => {
    prisma.pitch.findUnique.mockResolvedValue(samplePitch);

    const now = new Date('2026-12-30T01:00:00+07:00');
    await expect(
      service.create(
        'player-1',
        {
          pitchId: samplePitch.id,
          // 22:00 - 23:00 Cambodia time (venue closes at 22:00)
          startAt: '2026-12-30T15:00:00.000Z',
          endAt: '2026-12-30T16:00:00.000Z',
        },
        now,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks cancelling another player booking with ForbiddenException', async () => {
    prisma.booking.findUnique.mockResolvedValue({
      id: 'booking-1',
      userId: 'player-1',
      status: BookingStatus.PENDING,
      startAt: new Date('2026-12-30T19:00:00+07:00'),
    });

    await expect(service.cancel('player-2', 'booking-1')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('blocks cancelling a CONFIRMED booking less than 2 hours before start', async () => {
    const startAt = new Date('2026-12-30T19:00:00+07:00');
    const now = new Date('2026-12-30T17:30:00+07:00'); // only 1.5h left

    prisma.booking.findUnique.mockResolvedValue({
      id: 'booking-1',
      userId: 'player-1',
      status: BookingStatus.CONFIRMED,
      startAt,
    });

    await expect(service.cancel('player-1', 'booking-1', now)).rejects.toThrow(
      BadRequestException,
    );
  });
});
