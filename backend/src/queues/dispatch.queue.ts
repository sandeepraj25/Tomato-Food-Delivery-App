import { Queue } from 'bullmq';
import { createRedisClient } from '../config/redis';

export const DISPATCH_QUEUE_NAME = 'dispatch-orders';
export const OFFER_TIMEOUT_QUEUE_NAME = 'offer-timeouts';
export const OFFER_TTL_MS = 30_000;

export interface DispatchJobData {
  orderId: string;
  attempt: number;
}

export interface OfferTimeoutJobData {
  offerId: string;
}

const bullConnection = createRedisClient(true);

export const dispatchQueue = new Queue<DispatchJobData>(DISPATCH_QUEUE_NAME, {
  connection: bullConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 1000 },
    removeOnComplete: 200,
    removeOnFail: 500,
  },
});

export const offerTimeoutQueue = new Queue<OfferTimeoutJobData>(OFFER_TIMEOUT_QUEUE_NAME, {
  connection: bullConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 500 },
    removeOnComplete: 200,
    removeOnFail: 500,
  },
});

/**
 * Enqueues an asynchronous dispatch job for an order.
 * Uses deterministic jobId per attempt to prevent duplicate parallel jobs.
 */
export async function enqueueOrderDispatch(orderId: string, attempt = 1): Promise<void> {
  await dispatchQueue.add(
    'dispatch-order',
    { orderId, attempt },
    { jobId: `dispatch-${orderId}-attempt-${attempt}` }
  );
}

/**
 * Schedules a 30-second timeout check for a pending delivery offer.
 */
export async function enqueueOfferTimeout(
  offerId: string,
  delayMs: number = OFFER_TTL_MS
): Promise<void> {
  await offerTimeoutQueue.add(
    'offer-timeout',
    { offerId },
    { jobId: `timeout-${offerId}`, delay: delayMs }
  );
}

export async function closeDispatchQueues(): Promise<void> {
  await Promise.all([dispatchQueue.close(), offerTimeoutQueue.close()]);
  await bullConnection.quit();
}
