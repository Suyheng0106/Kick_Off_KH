import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { UploadsService } from '../uploads/uploads.service';
import { VenuesService } from './venues.service';

describe('VenuesService', () => {
  let service: VenuesService;
  let prisma: {
    venue: {
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
    venuePhoto: {
      create: jest.Mock;
    };
  };
  let uploadsService: {
    uploadVenuePhoto: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      venue: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      venuePhoto: {
        create: jest.fn(),
      },
    };
    uploadsService = {
      uploadVenuePhoto: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VenuesService,
        { provide: PrismaService, useValue: prisma },
        { provide: UploadsService, useValue: uploadsService },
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

  it('blocks photo upload before calling Cloudinary when owner does not own venue', async () => {
    prisma.venue.findUnique.mockResolvedValue({
      id: 'venue-1',
      ownerId: 'owner-1',
    });

    await expect(
      service.addPhoto('owner-2', 'venue-1', Buffer.from('fake-img')),
    ).rejects.toThrow(ForbiddenException);
    expect(uploadsService.uploadVenuePhoto).not.toHaveBeenCalled();
    expect(prisma.venuePhoto.create).not.toHaveBeenCalled();
  });

  it('uploads photo to Cloudinary and saves VenuePhoto record for the owner', async () => {
    prisma.venue.findUnique.mockResolvedValue({
      id: 'venue-1',
      ownerId: 'owner-1',
    });
    uploadsService.uploadVenuePhoto.mockResolvedValue(
      'https://res.cloudinary.com/demo/image/upload/pitch.jpg',
    );
    prisma.venuePhoto.create.mockResolvedValue({
      id: 'photo-1',
      venueId: 'venue-1',
      url: 'https://res.cloudinary.com/demo/image/upload/pitch.jpg',
    });

    const result = await service.addPhoto(
      'owner-1',
      'venue-1',
      Buffer.from('fake-img'),
    );

    expect(uploadsService.uploadVenuePhoto).toHaveBeenCalledTimes(1);
    expect(prisma.venuePhoto.create).toHaveBeenCalledWith({
      data: {
        venueId: 'venue-1',
        url: 'https://res.cloudinary.com/demo/image/upload/pitch.jpg',
      },
    });
    expect(result.url).toContain('cloudinary.com');
  });
});
