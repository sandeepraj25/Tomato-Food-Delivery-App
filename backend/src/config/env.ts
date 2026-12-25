import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  REDIS_URL: z.string().min(1, 'REDIS_URL is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  EVAL_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  ENABLE_EVAL_HOOKS: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  PAYMENT_WEBHOOK_SECRET: z.string().default('whsec_aiopen_r2_test'),
  LLM_API_KEY: z.string().optional().default(''),
  LLM_MODEL: z.string().default('gpt-4o-mini'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

/**
 * Evaluates whether evaluation hooks (/api/eval/*) are enabled.
 * Respects runtime process.env overrides and supports ENABLE_EVAL_HOOKS as an alias.
 */
export function isEvalEnabled(): boolean {
  if (process.env.EVAL_ENABLED !== undefined) {
    return process.env.EVAL_ENABLED === 'true';
  }
  if (process.env.ENABLE_EVAL_HOOKS !== undefined) {
    return process.env.ENABLE_EVAL_HOOKS === 'true';
  }
  return env.EVAL_ENABLED || env.ENABLE_EVAL_HOOKS;
}
