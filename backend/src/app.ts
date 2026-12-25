import cors from 'cors';
import express, { Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { checkDatabaseHealth } from './config/database';
import { env } from './config/env';
import { checkRedisHealth } from './config/redis';
import { openApiSpec } from './config/swagger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import authRoutes from './modules/auth/auth.routes';
import evalRoutes from './modules/eval/eval.routes';
import orderRoutes from './modules/orders/orders.routes';
import paymentRoutes from './modules/payments/payments.routes';
import restaurantRoutes from './modules/restaurants/restaurants.routes';
import riderRoutes from './modules/riders/riders.routes';
import supportRoutes from './modules/support/support.routes';

export interface RawBodyRequest extends Request {
  rawBody?: Buffer;
}

/**
 * Creates and configures the Express application instance.
 */
export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );

  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      max: env.NODE_ENV === 'production' ? 300 : 2000,
      standardHeaders: true,
      legacyHeaders: false,
      skip: (req) => req.path === '/health' || req.path.startsWith('/api/eval'),
    })
  );

  // Capture rawBody on every JSON request so webhook HMAC verification has exact bytes.
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        (req as RawBodyRequest).rawBody = buf;
      },
    })
  );

  app.use(requestLogger);

  app.get('/health', async (_req: Request, res: Response) => {
    const [postgres, redis] = await Promise.all([checkDatabaseHealth(), checkRedisHealth()]);
    const healthy = postgres && redis;

    res.status(healthy ? 200 : 503).json({
      status: healthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      services: {
        postgres: postgres ? 'up' : 'down',
        redis: redis ? 'up' : 'down',
      },
    });
  });

  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
  app.get('/docs.json', (_req: Request, res: Response) => {
    res.status(200).json(openApiSpec);
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/restaurants', restaurantRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/riders', riderRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/support', supportRoutes);
  app.use('/api/eval', evalRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
