import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { VenuesService } from './venues.service';

describe('VenuesService', () => {
  let service: VenuesService;
  let prisma: {
    venue: {
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      venue: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VenuesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<VenuesService>(VenuesService);
  });

  it('rejects creating a venue when openTime >= closeTime', () => {
    expect(() =>
      service.create('owner-1', {
        name: 'Test Arena',
        address: 'St 1',
        district: 'BKK',
        openTime: '22:00',
        closeTime: '06:00',
      }),
    ).toThrow(BadRequestException);
  });

  it('throws NotFoundException when venue does not exist', async () => {
    prisma.venue.findUnique.mockResolvedValue(null);
    await expect(service.findOne('missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('throws ForbiddenException when another owner tries to update a venue', async () => {
    prisma.venue.findUnique.mockResolvedValue({
      id: 'venue-1',
      ownerId: 'owner-1',
      openTime: '06:00',
      closeTime: '22:00',
    });

    await expect(
      service.update('owner-2', 'venue-1', { name: 'Hijacked Name' }),
    ).rejects.toThrow(ForbiddenException);
    expect(prisma.venue.update).not.toHaveBeenCalled();
  });
});
