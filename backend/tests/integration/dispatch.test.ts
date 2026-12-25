import { OfferStatus, OrderStatus, PaymentMethod, PaymentStatus, UserRole } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/database';
import { redis } from '../../src/config/redis';
import { hashPassword, signAuthToken } from '../../src/modules/auth/auth.service';
import { dispatchOrder, handleOfferTimeout } from '../../src/modules/dispatch/dispatch.service';
import { upsertRiderGeoLocation } from '../../src/modules/riders/riders.geo';
import { closeDispatchQueues } from '../../src/queues/dispatch.queue';

const app = createApp();

describe('Dispatch Concurrency & Edge-Case Integration Tests', () => {
  const createdUserIds: string[] = [];
  let restaurantId = '';
  let customerId = '';
  let rider1Id = '';
  let rider1Token = '';
  let rider2Id = '';
  let rider2Token = '';

  beforeAll(async () => {
    const pass = await hashPassword('Test@123');
    const ts = Date.now();

    const cust = await prisma.user.create({
      data: {
        email: `disp_cust_${ts}@example.com`,
        name: 'Disp Cust',
        passwordHash: pass,
        role: UserRole.CUSTOMER,
        customer: { create: {} },
      },
      include: { customer: true },
    });
    createdUserIds.push(cust.id);
    customerId = cust.customer!.id;

    const rest = await prisma.user.create({
      data: {
        email: `disp_rest_${ts}@example.com`,
        name: 'Disp Rest',
        passwordHash: pass,
        role: UserRole.RESTAURANT,
        restaurant: {
          create: {
            name: 'Disp Kitchen',
            slug: `disp-kitchen-${ts}`,
            address: 'CP Delhi',
            lat: 28.6139,
            lng: 77.209,
          },
        },
      },
      include: { restaurant: true },
    });
    createdUserIds.push(rest.id);
    restaurantId = rest.restaurant!.id;

    const r1 = await prisma.user.create({
      data: {
        email: `disp_r1_${ts}@example.com`,
        name: 'Rider 1',
        passwordHash: pass,
        role: UserRole.RIDER,
        rider: { create: { capacity: 1, isOnline: true } },
      },
      include: { rider: true },
    });
    createdUserIds.push(r1.id);
    rider1Id = r1.rider!.id;
    rider1Token = signAuthToken({
      sub: r1.id,
      role: UserRole.RIDER,
      email: r1.email,
      actorId: rider1Id,
    });

    const r2 = await prisma.user.create({
      data: {
        email: `disp_r2_${ts}@example.com`,
        name: 'Rider 2',
        passwordHash: pass,
        role: UserRole.RIDER,
        rider: { create: { capacity: 1, isOnline: true } },
      },
      include: { rider: true },
    });
    createdUserIds.push(r2.id);
    rider2Id = r2.rider!.id;
    rider2Token = signAuthToken({
      sub: r2.id,
      role: UserRole.RIDER,
      email: r2.email,
      actorId: rider2Id,
    });

    // Rider 1 is closer (0 km), Rider 2 is ~1.5 km away
    await upsertRiderGeoLocation(rider1Id, 28.6139, 77.209, true);
    await upsertRiderGeoLocation(rider2Id, 28.625, 77.22, true);
  });

  afterAll(async () => {
    await prisma.order.deleteMany({ where: { restaurantId } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await closeDispatchQueues();
    await prisma.$disconnect();
    await redis.quit();
  });

  it('prevents double offer on parallel dispatch and rejects late acceptance after timeout', async () => {
    const order = await prisma.order.create({
      data: {
        orderNumber: `DISP-${Date.now()}`,
        customerId,
        restaurantId,
        deliveryAddress: 'Delhi',
        deliveryLat: 28.63,
        deliveryLng: 77.22,
        status: OrderStatus.READY,
        paymentMethod: PaymentMethod.COD,
        paymentStatus: PaymentStatus.PENDING,
        subtotal: 500,
        total: 500,
      },
    });

    // Two workers dispatch same order simultaneously
    const [d1, d2] = await Promise.all([dispatchOrder(order.id, 1), dispatchOrder(order.id, 1)]);
    const offeredCount = [d1, d2].filter((d) => d.status === 'OFFERED').length;
    expect(offeredCount).toBe(1);

    const firstOfferId = (d1.status === 'OFFERED' ? d1.offerId : d2.offerId)!;

    // Simulate 30s timeout -> expires offer & dispatches to Rider 2
    const expired = await handleOfferTimeout(firstOfferId);
    expect(expired).toBe(true);
    await dispatchOrder(order.id, 2);

    // Late acceptance by Rider 1 must be rejected
    const lateRes = await request(app)
      .post(`/api/riders/${rider1Id}/offers/${firstOfferId}/accept`)
      .set('Authorization', `Bearer ${rider1Token}`);
    expect([409, 410]).toContain(lateRes.status);

    // Rider 2 sees the fallback offer and accepts it
    const offersRes = await request(app)
      .get(`/api/riders/${rider2Id}/offers`)
      .set('Authorization', `Bearer ${rider2Token}`);
    expect(offersRes.status).toBe(200);
    const offerForR2 = offersRes.body.offers.find((o: { order_id: string }) => o.order_id === order.id);
    expect(offerForR2).toBeTruthy();

    // Two parallel accept requests for the same offer -> only one succeeds
    const [acc1, acc2] = await Promise.all([
      request(app)
        .post(`/api/riders/${rider2Id}/offers/${offerForR2.offer_id}/accept`)
        .set('Authorization', `Bearer ${rider2Token}`),
      request(app)
        .post(`/api/riders/${rider2Id}/offers/${offerForR2.offer_id}/accept`)
        .set('Authorization', `Bearer ${rider2Token}`),
    ]);
    const successes = [acc1, acc2].filter((r) => r.status === 200);
    expect(successes.length).toBe(1);

    // Confirm only 1 Delivery row exists for this order
    const deliveries = await prisma.delivery.findMany({ where: { orderId: order.id } });
    expect(deliveries.length).toBe(1);
    expect(deliveries[0].riderId).toBe(rider2Id);

    // Also verify Rider 2 cannot exceed capacity=1
    const rider2Db = await prisma.rider.findUnique({ where: { id: rider2Id } });
    expect(rider2Db?.activeCount).toBe(1);

    // Cleanup offer statuses
    await prisma.deliveryOffer.updateMany({
      where: { orderId: order.id, status: OfferStatus.PENDING },
      data: { status: OfferStatus.EXPIRED },
    });
  });
});
