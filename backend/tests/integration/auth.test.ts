import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/database';
import { redis } from '../../src/config/redis';

const app = createApp();

describe('Auth Integration Tests', () => {
  const testEmail = `test_cust_${Date.now()}@example.com`;
  let token = '';

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await prisma.$disconnect();
    await redis.quit();
  });

  it('registers a customer, logs in, and accesses /api/auth/me', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Test Customer',
      email: testEmail,
      password: 'Password123',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.token).toBeTruthy();
    expect(regRes.body.data.user.role).toBe('CUSTOMER');

    const loginRes = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'Password123',
    });
    expect(loginRes.status).toBe(200);
    token = loginRes.body.data.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe(testEmail);
  });

  it('rejects invalid login credentials with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'WrongPassword',
    });
    expect(res.status).toBe(401);
  });
});
