import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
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
      update: jest.Mock;
    };
  };

  const configMap: Record<string, string> = {
    JWT_ACCESS_SECRET: 'test-access-secret',
    JWT_REFRESH_SECRET: 'test-refresh-secret',
    JWT_ACCESS_EXPIRES_IN: '15m',
    JWT_REFRESH_EXPIRES_IN: '7d',
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        JwtService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string) => configMap[key],
            getOrThrow: (key: string) => configMap[key],
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    it('hashes the password, creates a user, and issues tokens', async () => {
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
      await expect(
        bcrypt.compare('secret123', createCall.data.passwordHash),
      ).resolves.toBe(true);

      expect(result.user).not.toHaveProperty('passwordHash');
      expect(result.accessToken).toBeTruthy();
      expect(result.refreshToken).toBeTruthy();
      expect(prisma.user.update).toHaveBeenCalledTimes(1);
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

  describe('login', () => {
    it('returns user and JWT tokens on valid credentials', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        name: 'Dara Chan',
        phone: '098765432',
        role: Role.PLAYER,
        passwordHash,
        createdAt: new Date('2026-01-01T00:00:00Z'),
      });

      const result = await service.login({
        phone: '098765432',
        password: 'password123',
      });

      expect(result.user).not.toHaveProperty('passwordHash');
      expect(result.accessToken).toBeTruthy();
      expect(result.refreshToken).toBeTruthy();
      expect(prisma.user.update).toHaveBeenCalledTimes(1);
    });

    it('throws UnauthorizedException when password is wrong', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        name: 'Dara Chan',
        phone: '098765432',
        role: Role.PLAYER,
        passwordHash,
        createdAt: new Date('2026-01-01T00:00:00Z'),
      });

      await expect(
        service.login({ phone: '098765432', password: 'wrongpassword' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refresh', () => {
    it('rotates tokens when refresh token is valid and matches stored hash', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      prisma.user.findUnique.mockResolvedValueOnce({
        id: 'user-1',
        name: 'Dara Chan',
        phone: '098765432',
        role: Role.PLAYER,
        passwordHash,
        createdAt: new Date('2026-01-01T00:00:00Z'),
      });

      const loginResult = await service.login({
        phone: '098765432',
        password: 'password123',
      });

      const storedHash =
        prisma.user.update.mock.calls[0][0].data.refreshTokenHash;

      prisma.user.findUnique.mockResolvedValueOnce({
        id: 'user-1',
        phone: '098765432',
        role: Role.PLAYER,
        refreshTokenHash: storedHash,
      });

      const refreshed = await service.refresh(loginResult.refreshToken);
      expect(refreshed.accessToken).toBeTruthy();
      expect(refreshed.refreshToken).toBeTruthy();
    });

    it('rejects an invalid refresh token with UnauthorizedException', async () => {
      await expect(service.refresh('not-a-valid-jwt')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
