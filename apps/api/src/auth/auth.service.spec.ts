import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: {
      findUnique: jest.Mock;
      create: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('hashes the password with bcrypt and creates a user', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockImplementation(async ({ data }) => ({
      id: 'user-1',
      name: data.name,
      phone: data.phone,
      role: data.role,
      createdAt: new Date('2026-01-01T00:00:00Z'),
    }));

    const result = await service.register({
      name: '  Vannak Sok  ',
      phone: '012999888',
      password: 'secret123',
    });

    const createCall = prisma.user.create.mock.calls[0][0];
    expect(createCall.data.name).toBe('Vannak Sok');
    expect(createCall.data.role).toBe(Role.PLAYER);
    expect(createCall.data.passwordHash).not.toBe('secret123');
    await expect(
      bcrypt.compare('secret123', createCall.data.passwordHash),
    ).resolves.toBe(true);

    expect(result.user).not.toHaveProperty('passwordHash');
    expect(result.user.phone).toBe('012999888');
  });

  it('throws ConflictException when phone is already registered', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'existing-id' });

    await expect(
      service.register({
        name: 'Dara Chan',
        phone: '098765432',
        password: 'password123',
      }),
    ).rejects.toThrow(ConflictException);

    expect(prisma.user.create).not.toHaveBeenCalled();
  });
});
