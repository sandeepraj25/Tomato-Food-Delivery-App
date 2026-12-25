import { OrderStatus, PaymentMethod, PaymentStatus, UserRole } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { validateOrderTransition } from '../../src/modules/orders/order.stateMachine';
import { AppError } from '../../src/utils/AppError';

describe('Order State Machine Unit Tests', () => {
  it('allows legal lifecycle transitions for authorized roles when payment succeeded', () => {
    expect(() =>
      validateOrderTransition({
        fromStatus: OrderStatus.PLACED,
        toStatus: OrderStatus.ACCEPTED,
        actorRole: UserRole.RESTAURANT,
        paymentMethod: PaymentMethod.ONLINE,
        paymentStatus: PaymentStatus.SUCCEEDED,
      })
    ).not.toThrow();

    expect(() =>
      validateOrderTransition({
        fromStatus: OrderStatus.ACCEPTED,
        toStatus: OrderStatus.READY,
        actorRole: UserRole.RESTAURANT,
        paymentMethod: PaymentMethod.ONLINE,
        paymentStatus: PaymentStatus.SUCCEEDED,
      })
    ).not.toThrow();

    expect(() =>
      validateOrderTransition({
        fromStatus: OrderStatus.READY,
        toStatus: OrderStatus.PICKED_UP,
        actorRole: UserRole.RIDER,
        paymentMethod: PaymentMethod.ONLINE,
        paymentStatus: PaymentStatus.SUCCEEDED,
      })
    ).not.toThrow();

    expect(() =>
      validateOrderTransition({
        fromStatus: OrderStatus.PICKED_UP,
        toStatus: OrderStatus.DELIVERED,
        actorRole: UserRole.RIDER,
        paymentMethod: PaymentMethod.ONLINE,
        paymentStatus: PaymentStatus.SUCCEEDED,
      })
    ).not.toThrow();
  });

  it('rejects ACCEPTED on ONLINE order when payment is still PENDING', () => {
    expect(() =>
      validateOrderTransition({
        fromStatus: OrderStatus.PLACED,
        toStatus: OrderStatus.ACCEPTED,
        actorRole: UserRole.RESTAURANT,
        paymentMethod: PaymentMethod.ONLINE,
        paymentStatus: PaymentStatus.PENDING,
      })
    ).toThrowError(AppError);
  });

  it('allows ACCEPTED on COD order even when paymentStatus is PENDING', () => {
    expect(() =>
      validateOrderTransition({
        fromStatus: OrderStatus.PLACED,
        toStatus: OrderStatus.ACCEPTED,
        actorRole: UserRole.RESTAURANT,
        paymentMethod: PaymentMethod.COD,
        paymentStatus: PaymentStatus.PENDING,
      })
    ).not.toThrow();
  });

  it('rejects illegal transitions such as PLACED -> DELIVERED or DELIVERED -> CANCELLED', () => {
    expect(() =>
      validateOrderTransition({
        fromStatus: OrderStatus.PLACED,
        toStatus: OrderStatus.DELIVERED,
        actorRole: UserRole.ADMIN,
        paymentMethod: PaymentMethod.COD,
        paymentStatus: PaymentStatus.PENDING,
      })
    ).toThrowError(/Illegal order status transition/);

    expect(() =>
      validateOrderTransition({
        fromStatus: OrderStatus.DELIVERED,
        toStatus: OrderStatus.CANCELLED,
        actorRole: UserRole.ADMIN,
        paymentMethod: PaymentMethod.COD,
        paymentStatus: PaymentStatus.SUCCEEDED,
      })
    ).toThrowError(/Illegal order status transition/);
  });

  it('rejects unauthorized roles for transitions', () => {
    expect(() =>
      validateOrderTransition({
        fromStatus: OrderStatus.PLACED,
        toStatus: OrderStatus.ACCEPTED,
        actorRole: UserRole.CUSTOMER,
        paymentMethod: PaymentMethod.COD,
        paymentStatus: PaymentStatus.PENDING,
      })
    ).toThrowError(/not permitted/);
  });
});
