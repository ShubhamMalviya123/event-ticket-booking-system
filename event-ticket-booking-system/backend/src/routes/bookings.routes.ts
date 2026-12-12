import { Router } from 'express';
import { prisma } from '../config/prisma';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get('/me', authenticate, asyncHandler(async (req, res) => {
  const bookings = await prisma.booking.findMany({
    where: { userId: req.user!.id },
    include: { event: true },
    orderBy: { bookedAt: 'desc' }
  });
  res.json({ bookings });
}));

router.post('/:id/cancel', authenticate, asyncHandler(async (req, res) => {
  const booking = await prisma.$transaction(async tx => {
    const current = await tx.booking.findUnique({
      where: { id: req.params.id },
      include: { event: true }
    });
    if (!current) throw Object.assign(new Error('Booking not found.'), { statusCode: 404 });
    if (current.userId !== req.user!.id) throw Object.assign(new Error('You can only cancel your own bookings.'), { statusCode: 403 });
    if (current.status !== 'CONFIRMED') throw Object.assign(new Error('This booking has already been cancelled.'), { statusCode: 409 });
    if (current.event.startsAt <= new Date()) throw Object.assign(new Error('Bookings cannot be cancelled after the event starts.'), { statusCode: 400 });

    const updated = await tx.booking.updateMany({
      where: { id: current.id, userId: req.user!.id, status: 'CONFIRMED' },
      data: { status: 'CANCELLED', cancelledAt: new Date() }
    });
    if (updated.count !== 1) throw Object.assign(new Error('This booking has already been cancelled.'), { statusCode: 409 });

    await tx.event.update({
      where: { id: current.eventId },
      data: { seatsAvailable: { increment: current.tickets } }
    });
    return tx.booking.findUniqueOrThrow({ where: { id: current.id }, include: { event: true } });
  });
  res.json({ booking });
}));

export default router;
