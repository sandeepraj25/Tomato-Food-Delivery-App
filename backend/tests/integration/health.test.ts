import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/database';
import { redis } from '../../src/config/redis';

const app = createApp();

describe('Health & Error Middleware', () => {
  afterAll(async () => {
    await prisma.$disconnect();
    await redis.quit();
  });

  it('GET /health returns 200 with postgres and redis up', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.services).toEqual({
      postgres: 'up',
      redis: 'up',
    });
  });

  it('Unknown route returns standardized 404 error envelope', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Route GET /api/does-not-exist not found',
        details: [],
      },
    });
  });
});
