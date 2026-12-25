import { OrderStatus, PaymentMethod, PaymentStatus, UserRole } from '@prisma/client';
import { AppError } from '../../utils/AppError';

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PLACED]: [OrderStatus.ACCEPTED, OrderStatus.CANCELLED],
  [OrderStatus.ACCEPTED]: [OrderStatus.READY, OrderStatus.CANCELLED],
  [OrderStatus.READY]: [OrderStatus.PICKED_UP, OrderStatus.CANCELLED],
  [OrderStatus.PICKED_UP]: [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLED]: [],
};

const TRANSITION_ROLES: Record<string, UserRole[]> = {
  [`${OrderStatus.PLACED}->${OrderStatus.ACCEPTED}`]: [UserRole.RESTAURANT, UserRole.ADMIN],
  [`${OrderStatus.PLACED}->${OrderStatus.CANCELLED}`]: [
    UserRole.CUSTOMER,
    UserRole.RESTAURANT,
    UserRole.ADMIN,
  ],
  [`${OrderStatus.ACCEPTED}->${OrderStatus.READY}`]: [UserRole.RESTAURANT, UserRole.ADMIN],
  [`${OrderStatus.ACCEPTED}->${OrderStatus.CANCELLED}`]: [UserRole.RESTAURANT, UserRole.ADMIN],
  [`${OrderStatus.READY}->${OrderStatus.PICKED_UP}`]: [UserRole.RIDER, UserRole.ADMIN],
  [`${OrderStatus.READY}->${OrderStatus.CANCELLED}`]: [UserRole.ADMIN],
  [`${OrderStatus.PICKED_UP}->${OrderStatus.DELIVERED}`]: [UserRole.RIDER, UserRole.ADMIN],
};

export interface TransitionValidationContext {
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
  actorRole: UserRole;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
}

/**
 * Validates whether an order state transition is legal for the given role and payment state.
 * Throws AppError on illegal transitions, unauthorized roles, or unverified online payments.
 */
export function validateOrderTransition(ctx: TransitionValidationContext): void {
  const { fromStatus, toStatus, actorRole, paymentMethod, paymentStatus } = ctx;

  const allowedTargets = ALLOWED_TRANSITIONS[fromStatus] ?? [];
  if (!allowedTargets.includes(toStatus)) {
    throw new AppError(
      `Illegal order status transition from ${fromStatus} to ${toStatus}`,
      400,
      'ILLEGAL_STATUS_TRANSITION',
      { fromStatus, toStatus }
    );
  }

  const key = `${fromStatus}->${toStatus}`;
  const allowedRoles = TRANSITION_ROLES[key] ?? [];
  if (!allowedRoles.includes(actorRole)) {
    throw new AppError(
      `Role ${actorRole} is not permitted to transition order from ${fromStatus} to ${toStatus}`,
      403,
      'FORBIDDEN_STATUS_TRANSITION'
    );
  }

  // Mandatory payment rule: online orders must have verified payment before ACCEPTED.
  if (
    toStatus === OrderStatus.ACCEPTED &&
    paymentMethod !== PaymentMethod.COD &&
    paymentStatus !== PaymentStatus.SUCCEEDED
  ) {
    throw new AppError(
      'Order cannot be accepted until payment is verified',
      409,
      'PAYMENT_NOT_VERIFIED'
    );
  }
}
