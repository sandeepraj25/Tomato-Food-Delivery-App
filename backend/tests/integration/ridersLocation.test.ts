import { UserRole } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/database';
import { redis } from '../../src/config/redis';
import { hashPassword, signAuthToken } from '../../src/modules/auth/auth.service';
import { findNearbyOnlineRiderIds } from '../../src/modules/riders/riders.geo';

const app = createApp();

describe('Rider Location Integration Tests', () => {
  let riderUserId = '';
  let riderId = '';
  let riderToken = '';

  beforeAll(async () => {
    const pass = await hashPassword('Rider@123');
    const user = await prisma.user.create({
      data: {
        email: `geo_rider_${Date.now()}@example.com`,
        name: 'Geo Rider',
        passwordHash: pass,
        role: UserRole.RIDER,
        rider: { create: { capacity: 2 } },
      },
      include: { rider: true },
    });
    riderUserId = user.id;
    riderId = user.rider!.id;
    riderToken = signAuthToken({
      sub: user.id,
      role: UserRole.RIDER,
      email: user.email,
      actorId: riderId,
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: riderUserId } });
    await prisma.$disconnect();
    await redis.quit();
  });

  it('ingests valid location into Redis GEO and rejects invalid coordinates', async () => {
    const badRes = await request(app)
      .post(`/api/riders/${riderId}/location`)
      .set('Authorization', `Bearer ${riderToken}`)
      .send({ lat: 200, lng: 77.2 });
    expect(badRes.status).toBe(400);

    const okRes = await request(app)
      .post(`/api/riders/${riderId}/location`)
      .set('Authorization', `Bearer ${riderToken}`)
      .send({ lat: 28.6139, lng: 77.209, isOnline: true });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.isOnline).toBe(true);

    const nearby = await findNearbyOnlineRiderIds(28.614, 77.2095, 5);
    expect(nearby.some((r) => r.riderId === riderId)).toBe(true);
  });
});
