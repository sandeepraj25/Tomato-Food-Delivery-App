import { createApp } from './app';
import { prisma } from './config/database';
import { env } from './config/env';
import { logger } from './config/logger';
import { redis } from './config/redis';
import { trackingPubSub } from './modules/tracking/tracking.pubsub';
import { registerTrackingHooks } from './modules/tracking/tracking.service';
import { closeDispatchQueues } from './queues/dispatch.queue';
import { startDispatchWorkers, stopDispatchWorkers } from './workers/dispatch.worker';

registerTrackingHooks();
startDispatchWorkers();

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Tomato backend listening');
});

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, 'Shutdown signal received, closing server...');
  server.close(async () => {
    try {
      await stopDispatchWorkers();
      await closeDispatchQueues();
      await trackingPubSub.close();
      await prisma.$disconnect();
      await redis.quit();
      logger.info('PostgreSQL, Redis, and BullMQ closed cleanly');
      process.exit(0);
    } catch (err) {
      logger.error({ err }, 'Error during graceful shutdown');
      process.exit(1);
    }
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
