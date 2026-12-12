import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';
import { Role, EventCategory } from '@prisma/client';

describe('Ticket booking business rules', () => {
  let userId: string;
  let eventId: string;
  let token: string;
  const suffix = Date.now();

  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-at-least-32-characters';
    const user = await prisma.user.create({
      data: { name: 'Booking Test', email: `booking-${suffix}@example.com`, passwordHash: await bcrypt.hash('StrongPass123', 4), role: Role.USER }
    });
    userId = user.id;
    token = jwt.sign({ role: Role.USER, email: user.email }, process.env.JWT_SECRET, { subject: user.id });
    const event = await prisma.event.create({
      data: {
        eventCode: `TEST-${suffix}`, name: 'Test Event', venue: 'Test Venue',
        category: EventCategory.CONCERT, startsAt: new Date(Date.now() + 86400000),
        ticketPrice: 100, seatsAvailable: 3
      }
    });
    eventId = event.id;
  });

  afterAll(async () => {
    await prisma.booking.deleteMany({ where: { userId } });
    await prisma.event.deleteMany({ where: { id: eventId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it('rejects ticket quantity below one without changing seats', async () => {
    const response = await request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${token}`).send({ tickets: 0 });
    expect(response.status).toBe(400);
    const event = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    expect(event.seatsAvailable).toBe(3);
  });

  it('rejects a booking larger than available inventory', async () => {
    const response = await request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${token}`).send({ tickets: 4 });
    expect(response.status).toBe(409);
    const event = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    expect(event.seatsAvailable).toBe(3);
  });

  it('books tickets and stores the price snapshot', async () => {
    const response = await request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${token}`).send({ tickets: 2 });
    expect(response.status).toBe(201);
    expect(response.body.booking.tickets).toBe(2);
    expect(Number(response.body.booking.totalPrice)).toBe(200);
    const event = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    expect(event.seatsAvailable).toBe(1);
  });

  it('does not allow cancelling another user booking', async () => {
    const booking = await prisma.booking.findFirstOrThrow({ where: { userId, eventId } });
    const other = await prisma.user.create({
      data: { name: 'Other', email: `other-${suffix}@example.com`, passwordHash: 'unused' }
    });
    const otherToken = jwt.sign({ role: Role.USER, email: other.email }, process.env.JWT_SECRET!, { subject: other.id });
    const response = await request(app).post(`/api/bookings/${booking.id}/cancel`).set('Authorization', `Bearer ${otherToken}`);
    expect(response.status).toBe(403);
    await prisma.user.delete({ where: { id: other.id } });
  });

  it('cancels once, restores seats, and rejects a second cancellation', async () => {
    const booking = await prisma.booking.findFirstOrThrow({ where: { userId, eventId } });
    const response = await request(app).post(`/api/bookings/${booking.id}/cancel`).set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body.booking.status).toBe('CANCELLED');
    const event = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    expect(event.seatsAvailable).toBe(3);
    const second = await request(app).post(`/api/bookings/${booking.id}/cancel`).set('Authorization', `Bearer ${token}`);
    expect(second.status).toBe(409);
  });
});
