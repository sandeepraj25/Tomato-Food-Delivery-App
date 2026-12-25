import { PaymentMethod, PaymentStatus, UserRole } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/database';
import { env } from '../../src/config/env';
import { redis } from '../../src/config/redis';
import { hashPassword } from '../../src/modules/auth/auth.service';
import { computeWebhookSignature } from '../../src/modules/payments/payments.signature';

const app = createApp();

describe('Payment Webhook Integration Tests', () => {
  const userIds: string[] = [];
  let orderId = '';
  let restaurantId = '';

  beforeAll(async () => {
    const pass = await hashPassword('Test@123');
    const ts = Date.now();
    const cust = await prisma.user.create({
      data: {
        email: `pay_cust_${ts}@example.com`,
        name: 'Pay Cust',
        passwordHash: pass,
        role: UserRole.CUSTOMER,
        customer: { create: {} },
      },
      include: { customer: true },
    });
    userIds.push(cust.id);

    const rest = await prisma.user.create({
      data: {
        email: `pay_rest_${ts}@example.com`,
        name: 'Pay Rest',
        passwordHash: pass,
        role: UserRole.RESTAURANT,
        restaurant: {
          create: {
            name: 'Pay Kitchen',
            slug: `pay-kitchen-${ts}`,
            address: 'Delhi',
            lat: 28.61,
            lng: 77.21,
          },
        },
      },
      include: { restaurant: true },
    });
    userIds.push(rest.id);
    restaurantId = rest.restaurant!.id;

    const order = await prisma.order.create({
      data: {
        orderNumber: `PAY-${ts}`,
        customerId: cust.customer!.id,
        restaurantId,
        deliveryAddress: 'Delhi',
        deliveryLat: 28.61,
        deliveryLng: 77.21,
        paymentMethod: PaymentMethod.ONLINE,
        paymentStatus: PaymentStatus.PENDING,
        subtotal: 500,
        total: 500,
        payment: {
          create: { amount: 500, method: PaymentMethod.ONLINE, status: PaymentStatus.PENDING },
        },
      },
    });
    orderId = order.id;
  });

  afterAll(async () => {
    await prisma.paymentWebhookEvent.deleteMany({ where: { orderId } });
    await prisma.order.deleteMany({ where: { id: orderId } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.$disconnect();
    await redis.quit();
  });

  it('verifies valid webhook, prevents duplicate event processing, and rejects amount mismatch', async () => {
    const eventId = `evt_${Date.now()}`;
    const bodyStr = JSON.stringify({
      id: eventId,
      type: 'payment.succeeded',
      data: { order_id: orderId, amount: 500 },
    });
    const ts = Math.floor(Date.now() / 1000);
    const sig = computeWebhookSignature(env.PAYMENT_WEBHOOK_SECRET, ts, bodyStr);

    const res1 = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Signature', `t=${ts},v1=${sig}`)
      .send(bodyStr);
    expect(res1.status).toBe(200);
    expect(res1.body.duplicate).toBe(false);

    const updatedOrder = await prisma.order.findUnique({ where: { id: orderId } });
    expect(updatedOrder?.paymentStatus).toBe(PaymentStatus.SUCCEEDED);

    // Duplicate event -> ignored safely
    const resDup = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Signature', `t=${ts},v1=${sig}`)
      .send(bodyStr);
    expect(resDup.status).toBe(200);
    expect(resDup.body.duplicate).toBe(true);

    // Amount mismatch -> 400
    const badBody = JSON.stringify({
      id: `evt_bad_${Date.now()}`,
      type: 'payment.succeeded',
      data: { order_id: orderId, amount: 999 },
    });
    const badSig = computeWebhookSignature(env.PAYMENT_WEBHOOK_SECRET, ts, badBody);
    const resBad = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Signature', `t=${ts},v1=${badSig}`)
      .send(badBody);
    expect(resBad.status).toBe(400);
  });
});
