import { OrderStatus, UserRole } from '@prisma/client';
import { prisma } from '../../config/database';
import { AuthenticatedUser } from '../../types/auth.types';
import { AppError } from '../../utils/AppError';
import { calculateEtaMinutes, haversineDistanceKm } from '../../utils/geo';
import { registerDispatchTrackingHook } from '../dispatch/dispatch.service';
import { registerOrderStatusChangeHook } from '../orders/orders.service';
import { getRiderLiveLocation } from '../riders/riders.geo';
import { registerRiderLocationHook } from '../riders/riders.service';
import { trackingPubSub } from './tracking.pubsub';

const STATUS_PROGRESS: Record<OrderStatus, number> = {
  [OrderStatus.PLACED]: 0.1,
  [OrderStatus.ACCEPTED]: 0.25,
  [OrderStatus.READY]: 0.45,
  [OrderStatus.PICKED_UP]: 0.75,
  [OrderStatus.DELIVERED]: 1.0,
  [OrderStatus.CANCELLED]: 0,
};

/**
 * Builds an authoritative tracking snapshot from PostgreSQL + Redis live rider location.
 * Never fabricates rider coordinates when no live location is available.
 */
export async function getTrackingSnapshot(orderId: string, user: AuthenticatedUser) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      restaurant: { select: { id: true, name: true, lat: true, lng: true, prepTimeMinutes: true } },
      delivery: {
        include: {
          rider: {
            include: { user: { select: { name: true, phone: true } } },
          },
        },
      },
    },
  });

  if (!order) {
    throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
  }

  const isAuthorized =
    user.role === UserRole.ADMIN ||
    (user.role === UserRole.CUSTOMER && order.customerId === user.actorId) ||
    (user.role === UserRole.RESTAURANT && order.restaurantId === user.actorId) ||
    (user.role === UserRole.RIDER && order.delivery?.riderId === user.actorId);

  if (!isAuthorized) {
    throw new AppError('You do not have permission to track this order', 403, 'FORBIDDEN');
  }

  const riderId = order.delivery?.riderId ?? null;
  const liveLocation = riderId ? await getRiderLiveLocation(riderId) : null;

  let distanceRemainingKm: number | null = null;
  let etaMinutes: number | null = null;

  if (order.status === OrderStatus.DELIVERED) {
    distanceRemainingKm = 0;
    etaMinutes = 0;
  } else if (liveLocation) {
    distanceRemainingKm = haversineDistanceKm(
      liveLocation.lat,
      liveLocation.lng,
      order.deliveryLat,
      order.deliveryLng
    );
    const prepBuffer =
      order.status === OrderStatus.PLACED || order.status === OrderStatus.ACCEPTED
        ? order.restaurant.prepTimeMinutes
        : 0;
    etaMinutes = calculateEtaMinutes(distanceRemainingKm, prepBuffer);
  } else {
    const restToCustKm = haversineDistanceKm(
      order.restaurant.lat,
      order.restaurant.lng,
      order.deliveryLat,
      order.deliveryLng
    );
    distanceRemainingKm = restToCustKm;
    etaMinutes = calculateEtaMinutes(restToCustKm, order.restaurant.prepTimeMinutes);
  }

  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    progress: STATUS_PROGRESS[order.status],
    etaMinutes,
    distanceRemainingKm,
    rider: order.delivery
      ? {
          id: order.delivery.riderId,
          name: order.delivery.rider.user.name,
          phone: order.delivery.rider.user.phone,
          lat: liveLocation?.lat ?? null,
          lng: liveLocation?.lng ?? null,
          lastSeenAt: liveLocation?.lastSeenAt ?? null,
        }
      : null,
    restaurant: {
      id: order.restaurant.id,
      name: order.restaurant.name,
      lat: order.restaurant.lat,
      lng: order.restaurant.lng,
    },
    destination: {
      lat: order.deliveryLat,
      lng: order.deliveryLng,
    },
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Registers tracking Pub/Sub publishers for rider locations and dispatch events.
 */
export function registerTrackingHooks(): void {
  registerRiderLocationHook(async (riderId, lat, lng, activeOrderIds) => {
    const orders = await prisma.order.findMany({
      where: { id: { in: activeOrderIds } },
      select: { id: true, deliveryLat: true, deliveryLng: true, status: true },
    });

    await Promise.all(
      orders.map((order) => {
        const distanceRemainingKm = haversineDistanceKm(
          lat,
          lng,
          order.deliveryLat,
          order.deliveryLng
        );
        const etaMinutes = calculateEtaMinutes(distanceRemainingKm);
        return trackingPubSub.publish(order.id, 'location', {
          orderId: order.id,
          riderId,
          lat,
          lng,
          distanceRemainingKm,
          etaMinutes,
          status: order.status,
          timestamp: new Date().toISOString(),
        });
      })
    );
  });

  registerDispatchTrackingHook(async (orderId, eventType, data) => {
    await trackingPubSub.publish(orderId, eventType, data as Record<string, unknown>);
  });

  registerOrderStatusChangeHook(async (orderId, status) => {
    await trackingPubSub.publish(orderId, 'status', {
      orderId,
      status,
      progress: STATUS_PROGRESS[status],
      timestamp: new Date().toISOString(),
    });
  });
}
