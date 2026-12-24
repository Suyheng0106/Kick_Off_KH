import { PitchType, PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Seed Owner & Player test accounts (upsert = safe to re-run)
  const owner = await prisma.user.upsert({
    where: { phone: '012345678' },
    update: {},
    create: {
      name: 'Sokha Meas',
      phone: '012345678',
      passwordHash,
      role: Role.OWNER,
    },
  });

  const player = await prisma.user.upsert({
    where: { phone: '098765432' },
    update: {},
    create: {
      name: 'Dara Chan',
      phone: '098765432',
      passwordHash,
      role: Role.PLAYER,
    },
  });

  // 2. Seed Venues with Pitches & Photos (using fixed IDs so re-running doesn't duplicate)
  const venues = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Toul Kork Arena',
      address: 'St 315, Sangkat Boeung Kak 1, Phnom Penh',
      district: 'Toul Kork',
      openTime: '06:00',
      closeTime: '22:00',
      photoUrl:
        'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=800',
      pitches: [
        {
          id: '11111111-1111-4111-8111-111111111101',
          name: 'Pitch A (5v5)',
          type: PitchType.FIVE,
          pricePerHour: '15.00',
        },
        {
          id: '11111111-1111-4111-8111-111111111102',
          name: 'Pitch B (7v7)',
          type: PitchType.SEVEN,
          pricePerHour: '25.00',
        },
      ],
    },
    {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Sen Sok Futsal Park',
      address: 'St 1986, Sangkat Phnom Penh Thmey, Phnom Penh',
      district: 'Sen Sok',
      openTime: '07:00',
      closeTime: '23:00',
      photoUrl:
        'https://images.unsplash.com/photo-1575361204480-aadea25e6e68?w=800',
      pitches: [
        {
          id: '22222222-2222-4222-8222-222222222201',
          name: 'Court 1 (5v5)',
          type: PitchType.FIVE,
          pricePerHour: '14.00',
        },
        {
          id: '22222222-2222-4222-8222-222222222202',
          name: 'Court 2 (7v7)',
          type: PitchType.SEVEN,
          pricePerHour: '22.00',
        },
      ],
    },
  ];

  for (const v of venues) {
    await prisma.venue.upsert({
      where: { id: v.id },
      update: {},
      create: {
        id: v.id,
        ownerId: owner.id,
        name: v.name,
        address: v.address,
        district: v.district,
        openTime: v.openTime,
        closeTime: v.closeTime,
        photos: {
          create: [{ url: v.photoUrl }],
        },
        pitches: {
          create: v.pitches,
        },
      },
    });
  }

  console.log('Seed complete:');
  console.log(`  Owner:  ${owner.phone} / password123`);
  console.log(`  Player: ${player.phone} / password123`);
  console.log(`  Venues: ${venues.length} (with 4 pitches)`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
