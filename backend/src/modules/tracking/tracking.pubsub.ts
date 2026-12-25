import { EventEmitter } from 'events';
import { logger } from '../../config/logger';
import { createRedisClient, redis } from '../../config/redis';

export interface TrackingEventPayload {
  id: string;
  event: string;
  data: Record<string, unknown>;
}

const channelName = (orderId: string) => `order:track:${orderId}`;
const historyKey = (orderId: string) => `order:track:history:${orderId}`;

/**
 * Multiplexes Redis Pub/Sub channels over a single subscriber connection
 * so thousands of concurrent SSE clients do not open thousands of Redis connections.
 */
class TrackingPubSubManager {
  private subscriber = createRedisClient(false);
  private emitter = new EventEmitter();
  private refCounts = new Map<string, number>();

  constructor() {
    this.emitter.setMaxListeners(0);

    this.subscriber.on('message', (channel, message) => {
      this.emitter.emit(channel, message);
    });

    this.subscriber.on('error', (err) => {
      logger.error({ err: err.message }, 'Tracking Redis subscriber error');
    });
  }

  async publish(orderId: string, event: string, data: Record<string, unknown>): Promise<string> {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const payload: TrackingEventPayload = { id, event, data };
    const serialized = JSON.stringify(payload);

    await Promise.all([
      redis.publish(channelName(orderId), serialized),
      redis.lpush(historyKey(orderId), serialized),
      redis.ltrim(historyKey(orderId), 0, 19),
      redis.expire(historyKey(orderId), 3600),
    ]);

    return id;
  }

  async subscribe(
    orderId: string,
    listener: (payload: TrackingEventPayload) => void
  ): Promise<() => Promise<void>> {
    const ch = channelName(orderId);
    const wrapped = (raw: string) => {
      try {
        listener(JSON.parse(raw) as TrackingEventPayload);
      } catch (err) {
        logger.error({ err }, 'Failed to parse tracking Pub/Sub payload');
      }
    };

    const current = this.refCounts.get(ch) ?? 0;
    this.refCounts.set(ch, current + 1);
    this.emitter.on(ch, wrapped);

    if (current === 0) {
      await this.subscriber.subscribe(ch);
    }

    return async () => {
      this.emitter.off(ch, wrapped);
      const remaining = (this.refCounts.get(ch) ?? 1) - 1;
      if (remaining <= 0) {
        this.refCounts.delete(ch);
        await this.subscriber.unsubscribe(ch);
      } else {
        this.refCounts.set(ch, remaining);
      }
    };
  }

  async getMissedEvents(orderId: string, lastEventId: string): Promise<TrackingEventPayload[]> {
    const rawList = await redis.lrange(historyKey(orderId), 0, 19);
    const parsed = rawList
      .map((item) => JSON.parse(item) as TrackingEventPayload)
      .reverse();

    const idx = parsed.findIndex((e) => e.id === lastEventId);
    if (idx === -1) {
      return [];
    }
    return parsed.slice(idx + 1);
  }

  async close(): Promise<void> {
    await this.subscriber.quit();
  }
}

export const trackingPubSub = new TrackingPubSubManager();
