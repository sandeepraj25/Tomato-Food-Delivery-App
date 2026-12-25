import { DeliveryStatus, OfferStatus, OrderStatus, Prisma, UserRole } from '@prisma/client';
import { prisma } from '../../config/database';
import { logger } from '../../config/logger';
import {
  enqueueOfferTimeout,
  enqueueOrderDispatch,
  OFFER_TTL_MS,
} from '../../queues/dispatch.queue';
import { AuthenticatedUser } from '../../types/auth.types';
import { AppError } from '../../utils/AppError';
import { findEligibleNearbyRiders } from '../riders/riders.service';

type DispatchTrackingHook = (orderId: string, eventType: string, data: unknown) => Promise<void>;
let onDispatchEventHook: DispatchTrackingHook | null = null;

export function registerDispatchTrackingHook(hook: DispatchTrackingHook): void {
  onDispatchEventHook = hook;
}

/**
 * Core dispatch algorithm: selects the nearest eligible online rider with spare capacity,
 * creates a 30-second DeliveryOffer under an order row lock, and schedules timeout handling.
 */
export async function dispatchOrder(
  orderId: string,
  attempt = 1
): Promise<{ status: 'OFFERED' | 'ALREADY_ASSIGNED' | 'PENDING_OFFER_EXISTS' | 'NO_RIDERS' | 'NOT_READY'; offerId?: string; riderId?: string }> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      restaurant: { select: { lat: true, lng: true } },
      delivery: { select: { id: true } },
      offers: { select: { riderId: true, status: true, expiresAt: true } },
    },
  });

  if (!order || order.status !== OrderStatus.READY) {
    return { status: 'NOT_READY' };
  }

  if (order.delivery) {
    return { status: 'ALREADY_ASSIGNED' };
  }

  const now = new Date();
  const hasActivePending = order.offers.some(
    (o) => o.status === OfferStatus.PENDING && o.expiresAt > now
  );
  if (hasActivePending) {
    return { status: 'PENDING_OFFER_EXISTS' };
  }

  const excludedRiderIds = order.offers.map((o) => o.riderId);

  let candidates = await findEligibleNearbyRiders(
    order.restaurant.lat,
    order.restaurant.lng,
    10,
    excludedRiderIds
  );

  if (candidates.length === 0) {
    candidates = await findEligibleNearbyRiders(
      order.restaurant.lat,
      order.restaurant.lng,
      25,
      excludedRiderIds
    );
  }

  if (candidates.length === 0) {
    logger.warn({ orderId, attempt }, 'No eligible riders found for dispatch');
    return { status: 'NO_RIDERS' };
  }

  const candidateIds = candidates.map((c) => c.id);
  const existingRiders = await prisma.rider.findMany({
    where: { id: { in: candidateIds } },
    select: { id: true },
  });
  const validRiderIds = new Set(existingRiders.map((r) => r.id));
  const selected = candidates.find((c) => validRiderIds.has(c.id));
  if (!selected) {
    logger.warn({ orderId, attempt }, 'No persisted riders found for dispatch candidates');
    return { status: 'NO_RIDERS' };
  }
  const expiresAt = new Date(Date.now() + OFFER_TTL_MS);

  const createdOffer = await prisma.$transaction(async (tx) => {
    // Lock order row so two concurrent dispatch workers cannot create competing PENDING offers.
    await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${orderId} FOR UPDATE`;

    const existingDelivery = await tx.delivery.findUnique({ where: { orderId } });
    if (existingDelivery) {
      return null;
    }

    const activeOffer = await tx.deliveryOffer.findFirst({
      where: {
        orderId,
        status: OfferStatus.PENDING,
        expiresAt: { gt: new Date() },
      },
    });
    if (activeOffer) {
      return null;
    }

    return tx.deliveryOffer.create({
      data: {
        orderId,
        riderId: selected.id,
        status: OfferStatus.PENDING,
        expiresAt,
      },
    });
  });

  if (!createdOffer) {
    return { status: 'PENDING_OFFER_EXISTS' };
  }

  await enqueueOfferTimeout(createdOffer.id, OFFER_TTL_MS);

  logger.info(
    { orderId, offerId: createdOffer.id, riderId: selected.id, distanceKm: selected.distanceKm },
    'Delivery offer created'
  );

  return {
    status: 'OFFERED',
    offerId: createdOffer.id,
    riderId: selected.id,
  };
}

/**
 * Expires a pending offer after 30s and triggers fallback dispatch to the next rider.
 */
export async function handleOfferTimeout(offerId: string): Promise<boolean> {
  const expiredOffer = await prisma.$transaction(async (tx) => {
    const updated = await tx.deliveryOffer.updateMany({
      where: {
        id: offerId,
        status: OfferStatus.PENDING,
      },
      data: {
        status: OfferStatus.EXPIRED,
        respondedAt: new Date(),
      },
    });

    if (updated.count === 0) {
      return null;
    }

    return tx.deliveryOffer.findUnique({
      where: { id: offerId },
      select: { id: true, orderId: true, riderId: true },
    });
  });

  if (!expiredOffer) {
    return false;
  }

  const attemptCount = await prisma.deliveryOffer.count({
    where: { orderId: expiredOffer.orderId },
  });

  await enqueueOrderDispatch(expiredOffer.orderId, attemptCount + 1);
  logger.info({ offerId, orderId: expiredOffer.orderId }, 'Offer expired, re-dispatched');
  return true;
}

/**
 * Lists pending (non-expired) offers for a rider, formatted for the evaluation contract.
 */
export async function getRiderOffers(riderId: string, user: AuthenticatedUser) {
  if (user.role !== UserRole.ADMIN && user.actorId !== riderId) {
    throw new AppError('You can only view your own delivery offers', 403, 'FORBIDDEN');
  }

  const offers = await prisma.deliveryOffer.findMany({
    where: {
      riderId,
      status: OfferStatus.PENDING,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
    include: {
      order: {
        select: {
          orderNumber: true,
          deliveryAddress: true,
          total: true,
          restaurant: { select: { name: true, address: true } },
        },
      },
    },
  });

  return {
    offers: offers.map((o) => ({
      offer_id: o.id,
      order_id: o.orderId,
      order_number: o.order.orderNumber,
      restaurant_name: o.order.restaurant.name,
      restaurant_address: o.order.restaurant.address,
      delivery_address: o.order.deliveryAddress,
      expires_at: o.expiresAt.toISOString(),
      status: o.status,
    })),
  };
}

/**
 * Atomically accepts a delivery offer. Protects against:
 * - Late acceptance (expired offer)
 * - Double acceptance of the same offer
 * - Double assignment of the same order (row lock + Delivery.orderId unique constraint)
 * - Rider capacity overflow (atomic activeCount < capacity update)
 */
export async function acceptOffer(
  riderId: string,
  offerId: string,
  user: AuthenticatedUser
) {
  if (user.role !== UserRole.ADMIN && user.actorId !== riderId) {
    throw new AppError('You can only accept offers assigned to you', 403, 'FORBIDDEN');
  }

  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "DeliveryOffer" WHERE id = ${offerId} FOR UPDATE`;

    const offer = await tx.deliveryOffer.findUnique({
      where: { id: offerId },
    });

    if (!offer || offer.riderId !== riderId) {
      throw new AppError('Delivery offer not found', 404, 'OFFER_NOT_FOUND');
    }

    if (offer.status !== OfferStatus.PENDING) {
      throw new AppError(`Offer is already ${offer.status}`, 409, 'OFFER_NOT_PENDING');
    }

    if (offer.expiresAt <= new Date()) {
      await tx.deliveryOffer.update({
        where: { id: offer.id },
        data: { status: OfferStatus.EXPIRED, respondedAt: new Date() },
      });
      throw new AppError('Delivery offer has expired', 410, 'OFFER_EXPIRED');
    }

    await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${offer.orderId} FOR UPDATE`;
    await tx.$queryRaw`SELECT id FROM "Rider" WHERE id = ${riderId} FOR UPDATE`;

    const order = await tx.order.findUnique({
      where: { id: offer.orderId },
      include: { delivery: true },
    });

    if (!order || order.status !== OrderStatus.READY) {
      throw new AppError('Order is no longer available for pickup', 409, 'ORDER_NOT_READY');
    }

    if (order.delivery) {
      throw new AppError('Order is already assigned to a rider', 409, 'ORDER_ALREADY_ASSIGNED');
    }

    const updatedRiders = await tx.$executeRaw`
      UPDATE "Rider"
      SET "activeCount" = "activeCount" + 1
      WHERE id = ${riderId}
        AND "isOnline" = true
        AND "activeCount" < "capacity"
    `;

    if (updatedRiders === 0) {
      throw new AppError(
        'Rider is offline or has reached maximum delivery capacity',
        409,
        'RIDER_CAPACITY_REACHED'
      );
    }

    const acceptedOffer = await tx.deliveryOffer.update({
      where: { id: offer.id },
      data: {
        status: OfferStatus.ACCEPTED,
        respondedAt: new Date(),
      },
    });

    try {
      const delivery = await tx.delivery.create({
        data: {
          orderId: offer.orderId,
          riderId,
          status: DeliveryStatus.ASSIGNED,
        },
      });

      return { offer: acceptedOffer, delivery };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new AppError('Order is already assigned to a rider', 409, 'ORDER_ALREADY_ASSIGNED');
      }
      throw err;
    }
  });

  if (onDispatchEventHook) {
    onDispatchEventHook(result.delivery.orderId, 'rider_assigned', {
      orderId: result.delivery.orderId,
      riderId,
      deliveryId: result.delivery.id,
      assignedAt: result.delivery.assignedAt,
    }).catch((err) => {
      logger.error({ err, orderId: result.delivery.orderId }, 'Failed to emit rider_assigned');
    });
  }

  return result;
}

/**
 * Rejects a pending offer and immediately dispatches the order to the next eligible rider.
 */
export async function rejectOffer(
  riderId: string,
  offerId: string,
  user: AuthenticatedUser
) {
  if (user.role !== UserRole.ADMIN && user.actorId !== riderId) {
    throw new AppError('You can only reject offers assigned to you', 403, 'FORBIDDEN');
  }

  const offer = await prisma.$transaction(async (tx) => {
    const existing = await tx.deliveryOffer.findUnique({ where: { id: offerId } });
    if (!existing || existing.riderId !== riderId) {
      throw new AppError('Delivery offer not found', 404, 'OFFER_NOT_FOUND');
    }

    if (existing.status !== OfferStatus.PENDING) {
      throw new AppError(`Offer is already ${existing.status}`, 409, 'OFFER_NOT_PENDING');
    }

    return tx.deliveryOffer.update({
      where: { id: offerId },
      data: { status: OfferStatus.REJECTED, respondedAt: new Date() },
    });
  });

  const attemptCount = await prisma.deliveryOffer.count({
    where: { orderId: offer.orderId },
  });
  await enqueueOrderDispatch(offer.orderId, attemptCount + 1);

  return offer;
}
