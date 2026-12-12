import { z } from 'zod';

const futureDate = z.string().datetime({ offset: true }).refine(value => new Date(value) > new Date(), 'Event must be in the future.');
export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().transform(v => v.toLowerCase()),
  password: z.string().min(8).max(72)
});
export const loginSchema = z.object({
  email: z.string().trim().email().transform(v => v.toLowerCase()),
  password: z.string().min(1)
});
export const eventSchema = z.object({
  eventCode: z.string().trim().min(2).max(40).transform(v => v.toUpperCase()),
  name: z.string().trim().min(2).max(120),
  venue: z.string().trim().min(2).max(160),
  category: z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'OTHER']),
  startsAt: futureDate,
  ticketPrice: z.number().finite().min(0),
  seatsAvailable: z.number().int().min(0)
});
export const eventUpdateSchema = eventSchema.partial().extend({
  startsAt: z.string().datetime({ offset: true }).optional()
});
export const ticketsSchema = z.object({ tickets: z.number().int().min(1) });
export const seatsSchema = z.object({ seats: z.number().int().min(1) });
