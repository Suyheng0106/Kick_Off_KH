import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { BookingStatus, PitchType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PitchesService } from './pitches.service';

describe('PitchesService', () => {
  let service: PitchesService;
  let prisma: {
    venue: { findUnique: jest.Mock };
    pitch: { findUnique: jest.Mock; create: jest.Mock; update: jest.Mock };
    booking: { findMany: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      venue: { findUnique: jest.fn() },
      pitch: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      booking: {
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PitchesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<PitchesService>(PitchesService);
  });

  describe('owner CRUD', () => {
    it('blocks adding a pitch to another owner venue', async () => {
      prisma.venue.findUnique.mockResolvedValue({
        id: 'venue-1',
        ownerId: 'owner-1',
      });

      await expect(
        service.create('owner-2', 'venue-1', {
          name: 'Pitch C',
          type: PitchType.FIVE,
          pricePerHour: 15,
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.pitch.create).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when updating a missing pitch', async () => {
      prisma.pitch.findUnique.mockResolvedValue(null);

      await expect(
        service.update('owner-1', 'missing-pitch', { isActive: false }),
      ).rejects.toThrow(NotFoundException);
    });

    it('blocks updating a pitch owned by another owner', async () => {
      prisma.pitch.findUnique.mockResolvedValue({
        id: 'pitch-1',
        venue: { ownerId: 'owner-1' },
      });

      await expect(
        service.update('owner-2', 'pitch-1', { pricePerHour: 1 }),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.pitch.update).not.toHaveBeenCalled();
    });
  });

  describe('getAvailability', () => {
    const samplePitch = {
      id: 'pitch-1',
      name: 'Pitch A (5v5)',
      pricePerHour: '15.00',
      isActive: true,
      venue: {
        id: 'venue-1',
        name: 'Toul Kork Arena',
        openTime: '17:00',
        closeTime: '21:00',
      },
    };

    it('marks PAST, BOOKED, HELD, and AVAILABLE slots accurately without false back-to-back conflicts', async () => {
      prisma.pitch.findUnique.mockResolvedValue(samplePitch);
      prisma.booking.findMany.mockResolvedValue([
        {
          // 18:00 - 19:00 Cambodia time (CONFIRMED)
          startAt: new Date('2026-12-30T18:00:00+07:00'),
          endAt: new Date('2026-12-30T19:00:00+07:00'),
          status: BookingStatus.CONFIRMED,
        },
        {
          // 19:00 - 20:00 Cambodia time (active PENDING hold)
          startAt: new Date('2026-12-30T19:00:00+07:00'),
          endAt: new Date('2026-12-30T20:00:00+07:00'),
          status: BookingStatus.PENDING,
        },
      ]);

      // Simulate current time = 17:30 Cambodia time (so 17:00-18:00 is PAST)
      const now = new Date('2026-12-30T17:30:00+07:00');
      const result = await service.getAvailability('pitch-1', '2026-12-30', now);

      expect(result.slots).toHaveLength(4);
      expect(result.slots.map((s) => `${s.startTime}-${s.endTime}:${s.status}`)).toEqual([
        '17:00-18:00:PAST',
        '18:00-19:00:BOOKED',
        '19:00-20:00:HELD',
        '20:00-21:00:AVAILABLE',
      ]);
      expect(result.slots[3].isAvailable).toBe(true);
    });

    it('rejects impossible calendar dates like 2026-02-31', async () => {
      await expect(
        service.getAvailability('pitch-1', '2026-02-31'),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws NotFoundException for an inactive pitch', async () => {
      prisma.pitch.findUnique.mockResolvedValue({
        ...samplePitch,
        isActive: false,
      });

      await expect(
        service.getAvailability('pitch-1', '2026-12-30'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
