import { DeliveryStatus, UserRole } from '@prisma/client';
import { prisma } from '../../config/database';
import { logger } from '../../config/logger';
import { AuthenticatedUser } from '../../types/auth.types';
import { AppError } from '../../utils/AppError';
import { findNearbyOnlineRiderIds, upsertRiderGeoLocation } from './riders.geo';
import { UpdateLocationInput } from './riders.schema';

type LocationEventHook = (
  riderId: string,
  lat: number,
  lng: number,
  activeOrderIds: string[]
) => Promise<void>;

let onRiderLocationHook: LocationEventHook | null = null;

/**
 * Registers a hook to broadcast rider location updates to SSE subscribers.
 */
export function registerRiderLocationHook(hook: LocationEventHook): void {
  onRiderLocationHook = hook;
}

/**
 * High-frequency rider location ingestion: writes to Redis GEO + 60s TTL heartbeat,
 * updates DB availability only when needed, and notifies active delivery subscribers.
 */
export async function updateRiderLocation(
  riderId: string,
  user: AuthenticatedUser,
  input: UpdateLocationInput
) {
  if (user.role !== UserRole.ADMIN && user.actorId !== riderId) {
    throw new AppError('You can only update your own rider location', 403, 'FORBIDDEN');
  }

  const rider = await prisma.rider.findUnique({
    where: { id: riderId },
    select: { id: true, isOnline: true },
  });

  if (!rider) {
    throw new AppError('Rider not found', 404, 'RIDER_NOT_FOUND');
  }

  const { lastSeenAt } = await upsertRiderGeoLocation(
    riderId,
    input.lat,
    input.lng,
    input.isOnline
  );

  // Persist lastSeenAt & online status in PostgreSQL (lightweight single-row update).
  await prisma.rider.update({
    where: { id: riderId },
    data: {
      isOnline: input.isOnline,
      lastSeenAt: new Date(lastSeenAt),
    },
  });

  if (onRiderLocationHook && input.isOnline) {
    const activeDeliveries = await prisma.delivery.findMany({
      where: {
        riderId,
        status: { in: [DeliveryStatus.ASSIGNED, DeliveryStatus.PICKED_UP] },
      },
      select: { orderId: true },
    });

    if (activeDeliveries.length > 0) {
      const orderIds = activeDeliveries.map((d) => d.orderId);
      onRiderLocationHook(riderId, input.lat, input.lng, orderIds).catch((err) => {
        logger.error({ err, riderId }, 'Failed to publish rider location event');
      });
    }
  }

  return {
    riderId,
    lat: input.lat,
    lng: input.lng,
    isOnline: input.isOnline,
    lastSeenAt,
  };
}

/**
 * Finds nearby online riders who still have remaining delivery capacity.
 */
export async function findEligibleNearbyRiders(
  lat: number,
  lng: number,
  radiusKm = 10,
  excludeRiderIds: string[] = []
) {
  const geoRiders = await findNearbyOnlineRiderIds(lat, lng, radiusKm);
  if (geoRiders.length === 0) {
    return [];
  }

  const candidateIds = geoRiders
    .map((g) => g.riderId)
    .filter((id) => !excludeRiderIds.includes(id));

  if (candidateIds.length === 0) {
    return [];
  }

  const dbRiders = await prisma.rider.findMany({
    where: {
      id: { in: candidateIds },
      isOnline: true,
    },
    select: {
      id: true,
      capacity: true,
      activeCount: true,
    },
  });

  const eligibleMap = new Map(
    dbRiders.filter((r) => r.activeCount < r.capacity).map((r) => [r.id, r])
  );

  // Preserve Redis GEO proximity order (ASC distance).
  return geoRiders
    .filter((g) => eligibleMap.has(g.riderId))
    .map((g) => ({
      ...eligibleMap.get(g.riderId)!,
      distanceKm: g.distanceKm,
    }));
}
