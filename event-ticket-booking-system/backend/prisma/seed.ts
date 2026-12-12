import { PrismaClient, EventCategory, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import 'dotenv/config';

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL || 'admin@example.com';
  const password = process.env.ADMIN_PASSWORD || 'ChangeMe123!';
  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { email },
    update: { role: Role.ADMIN, passwordHash },
    create: { name: process.env.ADMIN_NAME || 'Event Admin', email, passwordHash, role: Role.ADMIN }
  });

  const samples = [
    { eventCode: 'MUSIC-2027-01', name: 'Live Music Night', venue: 'City Auditorium', category: EventCategory.CONCERT, startsAt: new Date('2027-02-20T18:30:00.000Z'), ticketPrice: 499, seatsAvailable: 150 },
    { eventCode: 'TECH-2027-01', name: 'Technology Summit', venue: 'Innovation Convention Centre', category: EventCategory.CONFERENCE, startsAt: new Date('2027-03-12T09:00:00.000Z'), ticketPrice: 799, seatsAvailable: 300 },
    { eventCode: 'SPORT-2027-01', name: 'City Football Final', venue: 'National Sports Ground', category: EventCategory.SPORTS, startsAt: new Date('2027-04-05T16:00:00.000Z'), ticketPrice: 299, seatsAvailable: 500 }
  ];

  for (const event of samples) {
    await prisma.event.upsert({ where: { eventCode: event.eventCode }, update: {}, create: event });
  }
  console.log(`Seed complete. Admin: ${email}`);
}

main().finally(() => prisma.$disconnect());
