import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';

describe('Authentication API', () => {
  const email = `test-${Date.now()}@example.com`;

  afterAll(async () => { await prisma.user.deleteMany({ where: { email } }); await prisma.$disconnect(); });

  it('registers a user without returning the password hash', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Test User', email, password: 'StrongPass123'
    });
    expect(response.status).toBe(201);
    expect(response.body.user.email).toBe(email);
    expect(response.body.user.passwordHash).toBeUndefined();
  });

  it('logs in and returns a JWT', async () => {
    const response = await request(app).post('/api/auth/login').send({ email, password: 'StrongPass123' });
    expect(response.status).toBe(200);
    expect(typeof response.body.token).toBe('string');
  });

  it('rejects an incorrect password', async () => {
    const response = await request(app).post('/api/auth/login').send({ email, password: 'wrong-password' });
    expect(response.status).toBe(401);
  });
});
