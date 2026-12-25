import { OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';

export type DelayCategory =
  | 'PAYMENT_PENDING'
  | 'RESTAURANT_PREP_DELAY'
  | 'RIDER_ASSIGNMENT_DELAY'
  | 'TRANSIT_DELAY'
  | 'ON_TIME'
  | 'DELIVERED'
  | 'CANCELLED';

export interface OrderSupportContext {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  restaurantName: string;
  prepTimeMinutes: number;
  estimatedMinutes: number;
  minutesSinceCreated: number;
  hasAssignedRider: boolean;
  riderName: string | null;
  etaMinutes: number | null;
  distanceRemainingKm: number | null;
}

/**
 * Classifies delay reasons deterministically from real order & dispatch state for operations.
 */
export function classifyOrderDelay(ctx: OrderSupportContext): {
  category: DelayCategory;
  reason: string;
} {
  if (ctx.status === OrderStatus.DELIVERED) {
    return { category: 'DELIVERED', reason: 'Order has already been delivered.' };
  }
  if (ctx.status === OrderStatus.CANCELLED) {
    return { category: 'CANCELLED', reason: 'Order was cancelled.' };
  }
  if (
    ctx.status === OrderStatus.PLACED &&
    ctx.paymentMethod === PaymentMethod.ONLINE &&
    ctx.paymentStatus !== PaymentStatus.SUCCEEDED
  ) {
    return {
      category: 'PAYMENT_PENDING',
      reason: `Payment is currently ${ctx.paymentStatus}. The restaurant cannot accept the order until payment is verified.`,
    };
  }
  if (
    (ctx.status === OrderStatus.PLACED || ctx.status === OrderStatus.ACCEPTED) &&
    ctx.minutesSinceCreated > ctx.prepTimeMinutes + 5
  ) {
    return {
      category: 'RESTAURANT_PREP_DELAY',
      reason: `${ctx.restaurantName} is taking longer than the usual ${ctx.prepTimeMinutes} minutes to prepare your order.`,
    };
  }
  if (ctx.status === OrderStatus.READY && !ctx.hasAssignedRider) {
    return {
      category: 'RIDER_ASSIGNMENT_DELAY',
      reason: 'Your food is ready at the restaurant and we are currently assigning a nearby delivery rider.',
    };
  }
  if (
    (ctx.status === OrderStatus.PICKED_UP || ctx.status === OrderStatus.READY) &&
    ctx.hasAssignedRider &&
    ctx.minutesSinceCreated > ctx.estimatedMinutes
  ) {
    return {
      category: 'TRANSIT_DELAY',
      reason: `Rider ${ctx.riderName ?? ''} is on the way, but transit is taking slightly longer than estimated.`,
    };
  }

  return {
    category: 'ON_TIME',
    reason: 'Your order is progressing normally within the estimated delivery window.',
  };
}

/**
 * Builds a safe, grounded fallback answer without any LLM call.
 */
export function buildGroundedFallbackAnswer(
  ctx: OrderSupportContext,
  delay: { category: DelayCategory; reason: string }
): string {
  const parts = [
    `Order ${ctx.orderNumber} from ${ctx.restaurantName} is currently ${ctx.status}.`,
    delay.reason,
  ];

  if (ctx.hasAssignedRider && ctx.riderName) {
    parts.push(`Assigned rider: ${ctx.riderName}.`);
  }
  if (ctx.etaMinutes !== null && ctx.status !== OrderStatus.DELIVERED && ctx.status !== OrderStatus.CANCELLED) {
    parts.push(`Estimated arrival: ~${ctx.etaMinutes} minutes.`);
  }

  return parts.join(' ');
}
