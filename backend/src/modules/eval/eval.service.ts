import { UserRole } from '@prisma/client';
import { prisma } from '../../config/database';
import { hashPassword, signAuthToken } from '../auth/auth.service';
import { upsertRiderGeoLocation } from '../riders/riders.geo';
import { CreateEvalActorsInput } from './eval.schema';

function jitterCoord(base: number, maxDelta = 0.015): number {
  return Number((base + (Math.random() * 2 - 1) * maxDelta).toFixed(6));
}

/**
 * Bulk-creates evaluation actors (riders, restaurants, customers) with usable JWT tokens
 * and seeds nearby Redis GEO coordinates for riders.
 */
export async function createEvalActors(input: CreateEvalActorsInput) {
  const passwordHash = await hashPassword('EvalPass@123');
  const batchId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const riders: Array<{ id: string; token: string; capacity: number }> = [];
  const restaurants: Array<{ id: string; token: string }> = [];
  const customers: Array<{ id: string; token: string }> = [];

  for (let i = 0; i < input.riders; i++) {
    const email = `eval_rider_${batchId}_${i}@tomato.eval`;
    const user = await prisma.user.create({
      data: {
        email,
        name: `Eval Rider ${i}`,
        passwordHash,
        role: UserRole.RIDER,
        rider: {
          create: {
            capacity: input.rider_capacity,
            isOnline: true,
            lastSeenAt: new Date(),
          },
        },
      },
      include: { rider: true },
    });

    const riderId = user.rider!.id;
    const lat = jitterCoord(input.near.lat, 0.012);
    const lng = jitterCoord(input.near.lng, 0.012);
    await upsertRiderGeoLocation(riderId, lat, lng, true);

    riders.push({
      id: riderId,
      capacity: user.rider!.capacity,
      token: signAuthToken({
        sub: user.id,
        role: UserRole.RIDER,
        email,
        actorId: riderId,
      }),
    });
  }

  for (let i = 0; i < input.restaurants; i++) {
    const email = `eval_rest_${batchId}_${i}@tomato.eval`;
    const user = await prisma.user.create({
      data: {
        email,
        name: `Eval Restaurant ${i}`,
        passwordHash,
        role: UserRole.RESTAURANT,
        restaurant: {
          create: {
            name: `Eval Kitchen ${i}`,
            slug: `eval-kitchen-${batchId}-${i}`,
            address: 'Evaluation Zone',
            lat: jitterCoord(input.near.lat, 0.008),
            lng: jitterCoord(input.near.lng, 0.008),
          },
        },
      },
      include: { restaurant: true },
    });

    const restaurantId = user.restaurant!.id;
    restaurants.push({
      id: restaurantId,
      token: signAuthToken({
        sub: user.id,
        role: UserRole.RESTAURANT,
        email,
        actorId: restaurantId,
      }),
    });
  }

  for (let i = 0; i < input.customers; i++) {
    const email = `eval_cust_${batchId}_${i}@tomato.eval`;
    const user = await prisma.user.create({
      data: {
        email,
        name: `Eval Customer ${i}`,
        passwordHash,
        role: UserRole.CUSTOMER,
        customer: { create: {} },
      },
      include: { customer: true },
    });

    const customerId = user.customer!.id;
    customers.push({
      id: customerId,
      token: signAuthToken({
        sub: user.id,
        role: UserRole.CUSTOMER,
        email,
        actorId: customerId,
      }),
    });
  }

  return { riders, restaurants, customers };
}
