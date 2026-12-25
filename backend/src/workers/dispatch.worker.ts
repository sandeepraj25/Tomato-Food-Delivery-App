import { Worker } from 'bullmq';
import { logger } from '../config/logger';
import { createRedisClient } from '../config/redis';
import { dispatchOrder, handleOfferTimeout } from '../modules/dispatch/dispatch.service';
import { registerOrderReadyHook } from '../modules/orders/orders.service';
import {
  DISPATCH_QUEUE_NAME,
  DispatchJobData,
  enqueueOrderDispatch,
  OFFER_TIMEOUT_QUEUE_NAME,
  OfferTimeoutJobData,
} from '../queues/dispatch.queue';

const workerConnection = createRedisClient(true);

let dispatchWorker: Worker<DispatchJobData> | null = null;
let timeoutWorker: Worker<OfferTimeoutJobData> | null = null;

/**
 * Initializes BullMQ workers and registers the Order READY -> Dispatch hook.
 */
export function startDispatchWorkers(): void {
  registerOrderReadyHook(async (orderId: string) => {
    await enqueueOrderDispatch(orderId, 1);
  });

  dispatchWorker = new Worker<DispatchJobData>(
    DISPATCH_QUEUE_NAME,
    async (job) => {
      const result = await dispatchOrder(job.data.orderId, job.data.attempt);
      logger.debug({ jobId: job.id, result }, 'Processed dispatch job');
      return result;
    },
    { connection: workerConnection, concurrency: 10 }
  );

  timeoutWorker = new Worker<OfferTimeoutJobData>(
    OFFER_TIMEOUT_QUEUE_NAME,
    async (job) => {
      const expired = await handleOfferTimeout(job.data.offerId);
      logger.debug({ jobId: job.id, expired }, 'Processed offer timeout job');
      return { expired };
    },
    { connection: workerConnection, concurrency: 10 }
  );

  dispatchWorker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, 'Dispatch worker job failed');
  });

  timeoutWorker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, 'Offer timeout worker job failed');
  });

  logger.info('Dispatch & offer-timeout BullMQ workers started');
}

export async function stopDispatchWorkers(): Promise<void> {
  await Promise.all([dispatchWorker?.close(), timeoutWorker?.close()]);
  await workerConnection.quit();
}
