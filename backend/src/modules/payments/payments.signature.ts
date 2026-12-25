import crypto from 'crypto';
import { AppError } from '../../utils/AppError';

export const WEBHOOK_TOLERANCE_SECONDS = 300; // 5 minutes

export interface ParsedSignatureHeader {
  timestamp: number;
  v1: string;
}

/**
 * Parses `t=<unix_seconds>,v1=<hex_hmac>` from X-Signature header.
 */
export function parseSignatureHeader(headerValue: string | undefined): ParsedSignatureHeader {
  if (!headerValue) {
    throw new AppError('Missing X-Signature header', 401, 'MISSING_SIGNATURE');
  }

  const parts = headerValue.split(',').map((p) => p.trim());
  let timestampStr: string | undefined;
  let v1: string | undefined;

  for (const part of parts) {
    const [key, value] = part.split('=');
    if (key === 't') timestampStr = value;
    if (key === 'v1') v1 = value;
  }

  const timestamp = Number(timestampStr);
  if (!timestampStr || !Number.isInteger(timestamp) || timestamp <= 0 || !v1) {
    throw new AppError('Malformed X-Signature header', 401, 'INVALID_SIGNATURE_FORMAT');
  }

  return { timestamp, v1 };
}

/**
 * Computes HMAC-SHA256 hex digest of `<t>.<rawBody>`.
 */
export function computeWebhookSignature(
  secret: string,
  timestamp: number,
  rawBody: string | Buffer
): string {
  const payload = `${timestamp}.${Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : rawBody}`;
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

/**
 * Verifies webhook signature using timing-safe comparison and validates timestamp freshness.
 */
export function verifyWebhookSignature(params: {
  headerValue: string | undefined;
  rawBody: Buffer | string | undefined;
  secret: string;
  nowSeconds?: number;
}): { timestamp: number } {
  const { headerValue, rawBody, secret, nowSeconds = Math.floor(Date.now() / 1000) } = params;

  if (!rawBody) {
    throw new AppError('Missing raw request body for signature verification', 400, 'MISSING_RAW_BODY');
  }

  const { timestamp, v1 } = parseSignatureHeader(headerValue);

  if (nowSeconds - timestamp > WEBHOOK_TOLERANCE_SECONDS || timestamp - nowSeconds > 60) {
    throw new AppError('Webhook timestamp is outside allowed tolerance', 401, 'EXPIRED_WEBHOOK_TIMESTAMP');
  }

  const expectedHex = computeWebhookSignature(secret, timestamp, rawBody);

  const actualBuf = Buffer.from(v1, 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');

  if (
    actualBuf.length === 0 ||
    actualBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(actualBuf, expectedBuf)
  ) {
    throw new AppError('Invalid webhook signature', 401, 'INVALID_SIGNATURE');
  }

  return { timestamp };
}
