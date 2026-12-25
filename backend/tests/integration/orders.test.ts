import { UserRole } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/database';
import { redis } from '../../src/config/redis';
import { hashPassword, signAuthToken } from '../../src/modules/auth/auth.service';

const app = createApp();

describe('Orders Integration Tests', () => {
  let customerToken = '';
  let restaurantToken = '';
  let restaurantId = '';
  let customerUserId = '';
  let restaurantUserId = '';

  beforeAll(async () => {
    const pass = await hashPassword('Test@123');
    const custUser = await prisma.user.create({
      data: {
        email: `order_cust_${Date.now()}@example.com`,
        name: 'Order Tester',
        passwordHash: pass,
        role: UserRole.CUSTOMER,
        customer: { create: {} },
      },
      include: { customer: true },
    });
    customerUserId = custUser.id;
    customerToken = signAuthToken({
      sub: custUser.id,
      role: UserRole.CUSTOMER,
      email: custUser.email,
      actorId: custUser.customer!.id,
    });

    const restUser = await prisma.user.create({
      data: {
        email: `order_rest_${Date.now()}@example.com`,
        name: 'Rest Tester',
        passwordHash: pass,
        role: UserRole.RESTAURANT,
        restaurant: {
          create: {
            name: 'Test Kitchen',
            slug: `test-kitchen-${Date.now()}`,
            address: 'Delhi',
            lat: 28.61,
            lng: 77.21,
          },
        },
      },
      include: { restaurant: true },
    });
    restaurantUserId = restUser.id;
    restaurantId = restUser.restaurant!.id;
    restaurantToken = signAuthToken({
      sub: restUser.id,
      role: UserRole.RESTAURANT,
      email: restUser.email,
      actorId: restaurantId,
    });
  });

  afterAll(async () => {
    await prisma.order.deleteMany({ where: { restaurantId } });
    await prisma.user.deleteMany({ where: { id: { in: [customerUserId, restaurantUserId] } } });
    await prisma.$disconnect();
    await redis.quit();
  });

  it('creates an order idempotently and rejects reused key with different payload', async () => {
    const payload = {
      restaurantId,
      paymentMethod: 'COD',
      items: [{ name: 'Paneer Tikka', quantity: 2, unitPrice: 250 }],
      total: 500,
    };

    const res1 = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .set('Idempotency-Key', 'idem-order-1')
      .send(payload);

    expect(res1.status).toBe(201);
    expect(res1.body.id).toBeTruthy();
    expect(res1.body.status).toBe('PLACED');
    expect(res1.body.total).toBe(500);

    // Same key, same payload -> returns original order
    const res2 = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .set('Idempotency-Key', 'idem-order-1')
      .send(payload);

    expect(res2.status).toBe(201);
    expect(res2.body.id).toBe(res1.body.id);

    // Same key, different payload -> 409 Conflict
    const res3 = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .set('Idempotency-Key', 'idem-order-1')
      .send({ ...payload, total: 600 });

    expect(res3.status).toBe(409);

    // Legal transition PLACED -> ACCEPTED (COD)
    const acceptRes = await request(app)
      .post(`/api/orders/${res1.body.id}/status`)
      .set('Authorization', `Bearer ${restaurantToken}`)
      .send({ status: 'ACCEPTED' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.status).toBe('ACCEPTED');

    // Illegal transition ACCEPTED -> DELIVERED
    const illegalRes = await request(app)
      .post(`/api/orders/${res1.body.id}/status`)
      .set('Authorization', `Bearer ${restaurantToken}`)
      .send({ status: 'DELIVERED' });
    expect(illegalRes.status).toBe(400);
  });
});
