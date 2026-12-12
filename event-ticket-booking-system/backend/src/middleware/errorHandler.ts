import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error && typeof error === 'object' && 'statusCode' in error) {
    const status = Number((error as { statusCode: number }).statusCode) || 400;
    return res.status(status).json({ message: (error as Error).message });
  }
  if (error instanceof ZodError) {
    return res.status(400).json({ message: 'Validation failed.', errors: error.flatten().fieldErrors });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') return res.status(409).json({ message: 'An event or account with that unique value already exists.' });
    if (error.code === 'P2025') return res.status(404).json({ message: 'Requested record was not found.' });
    if (error.code === 'P2003') return res.status(409).json({ message: 'This record is linked to existing bookings and cannot be deleted.' });
  }
  console.error(error);
  return res.status(500).json({ message: 'Internal server error.' });
}
