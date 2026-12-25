import { OrderStatus, PaymentMethod, PaymentStatus, UserRole } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/database';
import { redis } from '../../src/config/redis';
import { hashPassword, signAuthToken } from '../../src/modules/auth/auth.service';

const app = createApp();

describe('AI Support Integration Tests', () => {
  const userIds: string[] = [];
  let orderId = '';
  let ownerToken = '';
  let otherToken = '';

  beforeAll(async () => {
    const pass = await hashPassword('Test@123');
    const ts = Date.now();

    const c1 = await prisma.user.create({
      data: {
        email: `sup_c1_${ts}@example.com`,
        name: 'Sup Cust 1',
        passwordHash: pass,
        role: UserRole.CUSTOMER,
        customer: { create: {} },
      },
      include: { customer: true },
    });
    userIds.push(c1.id);
    ownerToken = signAuthToken({
      sub: c1.id,
      role: UserRole.CUSTOMER,
      email: c1.email,
      actorId: c1.customer!.id,
    });

    const c2 = await prisma.user.create({
      data: {
        email: `sup_c2_${ts}@example.com`,
        name: 'Sup Cust 2',
        passwordHash: pass,
        role: UserRole.CUSTOMER,
        customer: { create: {} },
      },
      include: { customer: true },
    });
    userIds.push(c2.id);
    otherToken = signAuthToken({
      sub: c2.id,
      role: UserRole.CUSTOMER,
      email: c2.email,
      actorId: c2.customer!.id,
    });

    const rest = await prisma.user.create({
      data: {
        email: `sup_rest_${ts}@example.com`,
        name: 'Sup Rest',
        passwordHash: pass,
        role: UserRole.RESTAURANT,
        restaurant: {
          create: {
            name: 'Sup Kitchen',
            slug: `sup-kitchen-${ts}`,
            address: 'Delhi',
            lat: 28.61,
            lng: 77.21,
          },
        },
      },
      include: { restaurant: true },
    });
    userIds.push(rest.id);

    const order = await prisma.order.create({
      data: {
        orderNumber: `SUP-${ts}`,
        customerId: c1.customer!.id,
        restaurantId: rest.restaurant!.id,
        deliveryAddress: 'Delhi',
        deliveryLat: 28.63,
        deliveryLng: 77.22,
        status: OrderStatus.READY,
        paymentMethod: PaymentMethod.COD,
        paymentStatus: PaymentStatus.PENDING,
        subtotal: 400,
        total: 400,
      },
    });
    orderId = order.id;
  });

  afterAll(async () => {
    await prisma.order.deleteMany({ where: { id: orderId } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.$disconnect();
    await redis.quit();
  });

  it('answers grounded status & delay classification and blocks unauthorized customer', async () => {
    const res = await request(app)
      .post('/api/support/ask')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ orderId, question: 'Why is my order taking time?' });

    expect(res.status).toBe(200);
    expect(res.body.data.orderStatus).toBe('READY');
    expect(res.body.data.delayCategory).toBe('RIDER_ASSIGNMENT_DELAY');
    expect(res.body.data.answer).toContain('READY');

    // Unauthorized customer cannot query another customer's order
    const unauth = await request(app)
      .post('/api/support/ask')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ orderId, question: 'Where is this order?' });
    expect(unauth.status).toBe(403);

    // Nonexistent order -> 404
    const notFound = await request(app)
      .post('/api/support/ask')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ orderId: 'nonexistent-order-id', question: 'Where is my order?' });
    expect(notFound.status).toBe(404);
  });
});
