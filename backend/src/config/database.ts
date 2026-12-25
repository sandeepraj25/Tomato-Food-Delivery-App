import { PrismaClient } from '@prisma/client';
import { env } from './env';

/**
 * Singleton PrismaClient instance for PostgreSQL access.
 */
export const prisma = new PrismaClient({
  log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

/**
 * Verifies PostgreSQL connectivity with a lightweight query.
 */
export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
