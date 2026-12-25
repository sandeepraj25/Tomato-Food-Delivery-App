import Redis from 'ioredis';
import { env } from './env';
import { logger } from './logger';

/**
 * Creates a Redis client instance. BullMQ workers/queues require maxRetriesPerRequest: null.
 */
export function createRedisClient(forBullMQ = false): Redis {
  const client = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: forBullMQ ? null : 3,
    enableReadyCheck: true,
    lazyConnect: false,
    ...(env.REDIS_URL.startsWith('rediss://') ? { tls: {} } : {}),
  });

  client.on('error', (err) => {
    logger.error({ err: err.message }, 'Redis connection error');
  });

  return client;
}

/**
 * Shared Redis client for GEO, availability, caching, and Pub/Sub publishing.
 */
export const redis = createRedisClient(false);

/**
 * Verifies Redis connectivity via PING.
 */
export async function checkRedisHealth(): Promise<boolean> {
  try {
    const pong = await redis.ping();
    return pong === 'PONG';
  } catch {
    return false;
  }
}
