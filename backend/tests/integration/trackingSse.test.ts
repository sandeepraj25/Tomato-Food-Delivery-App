import http from 'http';
import { PaymentMethod, PaymentStatus, UserRole } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/database';
import { redis } from '../../src/config/redis';
import { hashPassword, signAuthToken } from '../../src/modules/auth/auth.service';
import { trackingPubSub } from '../../src/modules/tracking/tracking.pubsub';
import { registerTrackingHooks } from '../../src/modules/tracking/tracking.service';

const app = createApp();

describe('SSE Order Tracking Integration Tests', () => {
  const userIds: string[] = [];
  let orderId = '';
  let ownerToken = '';
  let otherCustomerToken = '';
  let server: http.Server;
  let baseUrl = '';

  beforeAll(async () => {
    registerTrackingHooks();
    const pass = await hashPassword('Test@123');
    const ts = Date.now();

    const cust1 = await prisma.user.create({
      data: {
        email: `sse_c1_${ts}@example.com`,
        name: 'SSE Cust 1',
        passwordHash: pass,
        role: UserRole.CUSTOMER,
        customer: { create: {} },
      },
      include: { customer: true },
    });
    userIds.push(cust1.id);
    ownerToken = signAuthToken({
      sub: cust1.id,
      role: UserRole.CUSTOMER,
      email: cust1.email,
      actorId: cust1.customer!.id,
    });

    const cust2 = await prisma.user.create({
      data: {
        email: `sse_c2_${ts}@example.com`,
        name: 'SSE Cust 2',
        passwordHash: pass,
        role: UserRole.CUSTOMER,
        customer: { create: {} },
      },
      include: { customer: true },
    });
    userIds.push(cust2.id);
    otherCustomerToken = signAuthToken({
      sub: cust2.id,
      role: UserRole.CUSTOMER,
      email: cust2.email,
      actorId: cust2.customer!.id,
    });

    const rest = await prisma.user.create({
      data: {
        email: `sse_rest_${ts}@example.com`,
        name: 'SSE Rest',
        passwordHash: pass,
        role: UserRole.RESTAURANT,
        restaurant: {
          create: {
            name: 'SSE Kitchen',
            slug: `sse-kitchen-${ts}`,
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
        orderNumber: `SSE-${ts}`,
        customerId: cust1.customer!.id,
        restaurantId: rest.restaurant!.id,
        deliveryAddress: 'Delhi',
        deliveryLat: 28.63,
        deliveryLng: 77.22,
        paymentMethod: PaymentMethod.COD,
        paymentStatus: PaymentStatus.PENDING,
        subtotal: 300,
        total: 300,
      },
    });
    orderId = order.id;

    server = app.listen(0);
    const addr = server.address() as { port: number };
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    server.close();
    await prisma.order.deleteMany({ where: { id: orderId } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await trackingPubSub.close();
    await prisma.$disconnect();
    await redis.quit();
  });

  it('rejects unauthorized customer with 403', async () => {
    const res = await request(app)
      .get(`/api/orders/${orderId}/track`)
      .set('Authorization', `Bearer ${otherCustomerToken}`);
    expect(res.status).toBe(403);
  });

  it('streams initial snapshot and live status event over SSE', async () => {
    const received = await new Promise<string>((resolve, reject) => {
      const req = http.get(
        `${baseUrl}/api/orders/${orderId}/track`,
        { headers: { Authorization: `Bearer ${ownerToken}` } },
        (res) => {
          expect(res.statusCode).toBe(200);
          expect(res.headers['content-type']).toContain('text/event-stream');

          let buf = '';
          res.on('data', (chunk: Buffer) => {
            buf += chunk.toString('utf8');
            if (buf.includes('event: snapshot') && !buf.includes('event: status')) {
              void trackingPubSub.publish(orderId, 'status', {
                orderId,
                status: 'ACCEPTED',
              });
            }
            if (buf.includes('event: status') && buf.includes('ACCEPTED')) {
              req.destroy();
              resolve(buf);
            }
          });
        }
      );
      req.on('error', reject);
    });

    expect(received).toContain('event: snapshot');
    expect(received).toContain('event: status');
    expect(received).toContain('ACCEPTED');
  });
});
