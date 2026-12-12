import { Router } from 'express';
import { Prisma, Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { authenticate, requireAdmin } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { eventSchema, eventUpdateSchema, seatsSchema, ticketsSchema } from '../validation/schemas';

const router = Router();

router.get('/search', asyncHandler(async (req, res) => {
  const { name, venue, category, from, to, minPrice, maxPrice } = req.query;
  const where: Prisma.EventWhereInput = { startsAt: { gt: new Date() } };
  if (typeof name === 'string' && name.trim()) where.name = { contains: name.trim(), mode: 'insensitive' };
  if (typeof venue === 'string' && venue.trim()) where.venue = { contains: venue.trim(), mode: 'insensitive' };
  if (typeof category === 'string' && ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'OTHER'].includes(category.toUpperCase())) {
    where.category = category.toUpperCase() as Prisma.EnumEventCategoryFilter['equals'];
  }
  if (typeof from === 'string' || typeof to === 'string') {
    where.startsAt = { gt: new Date(), ...(typeof from === 'string' ? { gte: new Date(from) } : {}), ...(typeof to === 'string' ? { lte: new Date(to) } : {}) };
  }
  const price: Prisma.DecimalFilter = {};
  if (typeof minPrice === 'string' && Number.isFinite(Number(minPrice))) price.gte = Number(minPrice);
  if (typeof maxPrice === 'string' && Number.isFinite(Number(maxPrice))) price.lte = Number(maxPrice);
  if (Object.keys(price).length) where.ticketPrice = price;
  const events = await prisma.event.findMany({ where, orderBy: { startsAt: 'asc' } });
  res.json({ events });
}));

router.get('/', asyncHandler(async (_req, res) => {
  const events = await prisma.event.findMany({
    where: { startsAt: { gt: new Date() } },
    orderBy: { startsAt: 'asc' }
  });
  res.json({ events });
}));

router.post('/', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const input = eventSchema.parse(req.body);
  const event = await prisma.event.create({
    data: { ...input, startsAt: new Date(input.startsAt), ticketPrice: new Prisma.Decimal(input.ticketPrice) }
  });
  res.status(201).json({ event });
}));

router.put('/:id', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const input = eventUpdateSchema.parse(req.body);
  const data: Prisma.EventUpdateInput = { ...input };
  if (input.startsAt) data.startsAt = new Date(input.startsAt);
  if (input.ticketPrice !== undefined) data.ticketPrice = new Prisma.Decimal(input.ticketPrice);
  const event = await prisma.event.update({ where: { id: req.params.id }, data });
  res.json({ event });
}));

router.delete('/:id', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  await prisma.event.delete({ where: { id: req.params.id } });
  res.json({ message: 'Event deleted.' });
}));

router.post('/:id/add-seats', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const { seats } = seatsSchema.parse(req.body);
  const event = await prisma.event.update({
    where: { id: req.params.id },
    data: { seatsAvailable: { increment: seats } }
  });
  res.json({ event });
}));

router.post('/:id/book', authenticate, asyncHandler(async (req, res) => {
  const { tickets } = ticketsSchema.parse(req.body);
  const eventId = req.params.id;
  const userId = req.user!.id;

  const booking = await prisma.$transaction(async tx => {
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) throw Object.assign(new Error('Event not found.'), { statusCode: 404 });
    if (event.startsAt <= new Date()) throw Object.assign(new Error('This event has already started and cannot be booked.'), { statusCode: 400 });

    const update = await tx.event.updateMany({
      where: { id: eventId, startsAt: { gt: new Date() }, seatsAvailable: { gte: tickets } },
      data: { seatsAvailable: { decrement: tickets } }
    });
    if (update.count !== 1) throw Object.assign(new Error('Not enough seats are available.'), { statusCode: 409 });

    const unitPrice = new Prisma.Decimal(event.ticketPrice);
    return tx.booking.create({
      data: {
        userId, eventId, tickets, unitPrice,
        totalPrice: unitPrice.mul(tickets)
      },
      include: { event: true }
    });
  });
  res.status(201).json({ booking });
}));

export default router;
