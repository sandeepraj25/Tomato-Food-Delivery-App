import Redis from 'ioredis';
import { redis as defaultRedis } from '../../config/redis';

export const RIDERS_GEO_KEY = 'riders:geo';
export const RIDER_HEARTBEAT_TTL_SECONDS = 60;

export const riderHeartbeatKey = (riderId: string) => `rider:heartbeat:${riderId}`;
export const riderMetaKey = (riderId: string) => `rider:meta:${riderId}`;

export interface NearbyGeoRider {
  riderId: string;
  distanceKm: number;
}

export interface RiderLiveLocation {
  riderId: string;
  lat: number;
  lng: number;
  lastSeenAt: string;
  isOnline: boolean;
}

/**
 * Stores rider coordinates in Redis GEO and refreshes the 60-second heartbeat TTL.
 * If isOnline is false, removes the rider from active GEO & heartbeat sets.
 */
export async function upsertRiderGeoLocation(
  riderId: string,
  lat: number,
  lng: number,
  isOnline: boolean,
  client: Redis = defaultRedis
): Promise<{ lastSeenAt: string }> {
  const nowIso = new Date().toISOString();
  const pipeline = client.pipeline();

  if (!isOnline) {
    pipeline.zrem(RIDERS_GEO_KEY, riderId);
    pipeline.del(riderHeartbeatKey(riderId));
    pipeline.hset(riderMetaKey(riderId), {
      lat: String(lat),
      lng: String(lng),
      lastSeenAt: nowIso,
      isOnline: 'false',
    });
    await pipeline.exec();
    return { lastSeenAt: nowIso };
  }

  // Note: Redis GEOADD takes longitude first, then latitude.
  pipeline.geoadd(RIDERS_GEO_KEY, lng, lat, riderId);
  pipeline.set(riderHeartbeatKey(riderId), nowIso, 'EX', RIDER_HEARTBEAT_TTL_SECONDS);
  pipeline.hset(riderMetaKey(riderId), {
    lat: String(lat),
    lng: String(lng),
    lastSeenAt: nowIso,
    isOnline: 'true',
  });
  await pipeline.exec();

  return { lastSeenAt: nowIso };
}

/**
 * Queries Redis GEO for riders within radiusKm, filters out riders whose 60s heartbeat
 * expired (stale/offline), and lazily removes stale entries from the GEO index.
 */
export async function findNearbyOnlineRiderIds(
  lat: number,
  lng: number,
  radiusKm = 10,
  limit = 50,
  client: Redis = defaultRedis
): Promise<NearbyGeoRider[]> {
  const raw = (await client.geosearch(
    RIDERS_GEO_KEY,
    'FROMLONLAT',
    lng,
    lat,
    'BYRADIUS',
    radiusKm,
    'km',
    'WITHDIST',
    'ASC',
    'COUNT',
    limit
  )) as Array<[string, string]>;

  if (!raw || raw.length === 0) {
    return [];
  }

  const pipeline = client.pipeline();
  for (const [riderId] of raw) {
    pipeline.exists(riderHeartbeatKey(riderId));
  }
  const heartbeats = await pipeline.exec();

  const active: NearbyGeoRider[] = [];
  const staleIds: string[] = [];

  raw.forEach(([riderId, distStr], idx) => {
    const alive = heartbeats?.[idx]?.[1] === 1;
    if (alive) {
      active.push({ riderId, distanceKm: Number(distStr) });
    } else {
      staleIds.push(riderId);
    }
  });

  if (staleIds.length > 0) {
    await client.zrem(RIDERS_GEO_KEY, ...staleIds);
  }

  return active;
}

/**
 * Reads a rider's latest live location from Redis if their heartbeat is still active.
 */
export async function getRiderLiveLocation(
  riderId: string,
  client: Redis = defaultRedis
): Promise<RiderLiveLocation | null> {
  const [alive, meta] = await Promise.all([
    client.exists(riderHeartbeatKey(riderId)),
    client.hgetall(riderMetaKey(riderId)),
  ]);

  if (!meta || !meta.lat || !meta.lng) {
    return null;
  }

  return {
    riderId,
    lat: Number(meta.lat),
    lng: Number(meta.lng),
    lastSeenAt: meta.lastSeenAt,
    isOnline: alive === 1 && meta.isOnline === 'true',
  };
}
