import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PitchType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PitchesService } from './pitches.service';

describe('PitchesService', () => {
  let service: PitchesService;
  let prisma: {
    venue: { findUnique: jest.Mock };
    pitch: { findUnique: jest.Mock; create: jest.Mock; update: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      venue: { findUnique: jest.fn() },
      pitch: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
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
