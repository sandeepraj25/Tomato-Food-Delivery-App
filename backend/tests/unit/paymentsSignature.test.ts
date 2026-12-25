import { describe, expect, it } from 'vitest';
import {
  computeWebhookSignature,
  verifyWebhookSignature,
} from '../../src/modules/payments/payments.signature';

describe('Payment Webhook Signature Unit Tests', () => {
  const secret = 'whsec_aiopen_r2_test';
  const rawBody = JSON.stringify({
    id: 'evt_123',
    type: 'payment.succeeded',
    data: { order_id: 'ord_1', amount: 500 },
  });

  it('accepts a valid HMAC-SHA256 signature within timestamp tolerance', () => {
    const now = 1_700_000_000;
    const sig = computeWebhookSignature(secret, now, rawBody);
    const result = verifyWebhookSignature({
      headerValue: `t=${now},v1=${sig}`,
      rawBody,
      secret,
      nowSeconds: now + 10,
    });
    expect(result.timestamp).toBe(now);
  });

  it('rejects a modified payload (signature mismatch)', () => {
    const now = 1_700_000_000;
    const sig = computeWebhookSignature(secret, now, rawBody);
    const tamperedBody = rawBody.replace('500', '100');

    expect(() =>
      verifyWebhookSignature({
        headerValue: `t=${now},v1=${sig}`,
        rawBody: tamperedBody,
        secret,
        nowSeconds: now + 5,
      })
    ).toThrowError(/Invalid webhook signature/);
  });

  it('rejects expired timestamps (> 300s old)', () => {
    const oldTs = 1_700_000_000;
    const sig = computeWebhookSignature(secret, oldTs, rawBody);

    expect(() =>
      verifyWebhookSignature({
        headerValue: `t=${oldTs},v1=${sig}`,
        rawBody,
        secret,
        nowSeconds: oldTs + 301,
      })
    ).toThrowError(/outside allowed tolerance/);
  });

  it('rejects missing or forged signatures', () => {
    const now = 1_700_000_000;
    expect(() =>
      verifyWebhookSignature({
        headerValue: undefined,
        rawBody,
        secret,
        nowSeconds: now,
      })
    ).toThrowError(/Missing X-Signature/);

    expect(() =>
      verifyWebhookSignature({
        headerValue: `t=${now},v1=deadbeef`,
        rawBody,
        secret,
        nowSeconds: now,
      })
    ).toThrowError(/Invalid webhook signature/);
  });
});
