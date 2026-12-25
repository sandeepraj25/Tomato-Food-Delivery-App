import { OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  buildGroundedFallbackAnswer,
  classifyOrderDelay,
  OrderSupportContext,
} from '../../src/modules/support/support.tools';

function baseCtx(overrides: Partial<OrderSupportContext> = {}): OrderSupportContext {
  return {
    orderId: 'ord-1',
    orderNumber: 'TMT-1001',
    status: OrderStatus.ACCEPTED,
    paymentMethod: PaymentMethod.ONLINE,
    paymentStatus: PaymentStatus.SUCCEEDED,
    restaurantName: 'Spice Route Kitchen',
    prepTimeMinutes: 20,
    estimatedMinutes: 35,
    minutesSinceCreated: 10,
    hasAssignedRider: false,
    riderName: null,
    etaMinutes: 25,
    distanceRemainingKm: 3.2,
    ...overrides,
  };
}

describe('AI Support Delay Classifier & Fallback Unit Tests', () => {
  it('classifies PAYMENT_PENDING when online order is unverified', () => {
    const ctx = baseCtx({
      status: OrderStatus.PLACED,
      paymentStatus: PaymentStatus.PENDING,
    });
    const delay = classifyOrderDelay(ctx);
    expect(delay.category).toBe('PAYMENT_PENDING');
    const answer = buildGroundedFallbackAnswer(ctx, delay);
    expect(answer).toContain('TMT-1001');
    expect(answer).toContain('PLACED');
  });

  it('classifies RESTAURANT_PREP_DELAY when prep exceeds prepTimeMinutes + 5', () => {
    const ctx = baseCtx({
      status: OrderStatus.ACCEPTED,
      minutesSinceCreated: 30,
    });
    const delay = classifyOrderDelay(ctx);
    expect(delay.category).toBe('RESTAURANT_PREP_DELAY');
  });

  it('classifies RIDER_ASSIGNMENT_DELAY when READY without a rider', () => {
    const ctx = baseCtx({
      status: OrderStatus.READY,
      hasAssignedRider: false,
    });
    const delay = classifyOrderDelay(ctx);
    expect(delay.category).toBe('RIDER_ASSIGNMENT_DELAY');
  });

  it('classifies ON_TIME when within normal window', () => {
    const ctx = baseCtx();
    const delay = classifyOrderDelay(ctx);
    expect(delay.category).toBe('ON_TIME');
  });
});
