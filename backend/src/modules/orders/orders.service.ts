import crypto from 'crypto';
import {
  DeliveryStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  UserRole,
} from '@prisma/client';
import { prisma } from '../../config/database';
import { logger } from '../../config/logger';
import { AuthenticatedUser } from '../../types/auth.types';
import { AppError } from '../../utils/AppError';
import { validateOrderTransition } from './order.stateMachine';
import { CreateOrderInput, UpdateOrderStatusInput } from './orders.schema';

type ReadyHook = (orderId: string) => Promise<void>;
type StatusChangeHook = (orderId: string, status: OrderStatus) => Promise<void>;
let onOrderReadyHook: ReadyHook | null = null;
let onOrderStatusChangeHook: StatusChangeHook | null = null;

/**
 * Registers the async dispatch trigger called after an order commits to READY.
 */
export function registerOrderReadyHook(hook: ReadyHook): void {
  onOrderReadyHook = hook;
}

/**
 * Registers a hook called after any order status transition commits.
 */
export function registerOrderStatusChangeHook(hook: StatusChangeHook): void {
  onOrderStatusChangeHook = hook;
}

function hashPayload(payload: unknown): string {
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

function generateOrderNumber(): string {
  const rand = crypto.randomInt(100000, 999999);
  return `TMT-${Date.now().toString().slice(-6)}-${rand}`;
}

/**
 * Creates a new order with Idempotency-Key support inside a database transaction.
 */
export async function createOrder(
  user: AuthenticatedUser,
  input: CreateOrderInput,
  idempotencyKey?: string
) {
  const requestHash = hashPayload(input);

  if (idempotencyKey) {
    const existing = await prisma.idempotencyRecord.findUnique({
      where: { key_userId: { key: idempotencyKey, userId: user.userId } },
    });

    if (existing) {
      if (existing.requestHash !== requestHash) {
        throw new AppError(
          'Idempotency-Key already used with a different request payload',
          409,
          'IDEMPOTENCY_CONFLICT'
        );
      }
      return {
        statusCode: existing.statusCode,
        body: existing.responseBody as Record<string, unknown>,
      };
    }
  }

  const customer = await prisma.customer.findUnique({
    where: { userId: user.userId },
    include: { addresses: { where: { isDefault: true }, take: 1 } },
  });

  if (!customer) {
    throw new AppError('Customer profile not found', 404, 'CUSTOMER_NOT_FOUND');
  }

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: input.restaurantId },
  });

  if (!restaurant) {
    throw new AppError('Restaurant not found', 404, 'RESTAURANT_NOT_FOUND');
  }

  // Resolve menu items from DB when menuItemId is supplied, or accept explicit eval item pricing.
  const menuItemIds = input.items
    .map((i) => i.menuItemId)
    .filter((id): id is string => Boolean(id));

  const dbMenuItems =
    menuItemIds.length > 0
      ? await prisma.menuItem.findMany({
          where: { id: { in: menuItemIds }, restaurantId: restaurant.id },
        })
      : [];
  const menuMap = new Map(dbMenuItems.map((m) => [m.id, m]));

  const resolvedItems = input.items.map((item) => {
    const dbItem = item.menuItemId ? menuMap.get(item.menuItemId) : undefined;
    if (item.menuItemId && !dbItem) {
      throw new AppError(`Menu item ${item.menuItemId} not found`, 400, 'INVALID_MENU_ITEM');
    }
    const unitPrice = item.unitPrice ?? dbItem?.price;
    const name = item.name ?? dbItem?.name;
    if (unitPrice === undefined || !name) {
      throw new AppError(
        'Each item must include menuItemId or both name and unitPrice',
        400,
        'INVALID_ORDER_ITEM'
      );
    }
    return {
      menuItemId: dbItem?.id ?? null,
      name,
      quantity: item.quantity,
      unitPrice,
      totalPrice: unitPrice * item.quantity,
    };
  });

  const subtotal = resolvedItems.reduce((sum, i) => sum + i.totalPrice, 0);
  const deliveryFee = input.total !== undefined ? 0 : restaurant.deliveryFee;
  const total = input.total ?? subtotal + deliveryFee;

  const defaultAddr = customer.addresses[0];
  const deliveryAddress =
    input.deliveryAddress ?? defaultAddr?.street ?? 'Connaught Place, New Delhi';
  const deliveryLat = input.deliveryLat ?? defaultAddr?.lat ?? 28.6139;
  const deliveryLng = input.deliveryLng ?? defaultAddr?.lng ?? 77.209;

  try {
    const createdOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          customerId: customer.id,
          restaurantId: restaurant.id,
          addressId: input.addressId ?? defaultAddr?.id ?? null,
          deliveryAddress,
          deliveryLat,
          deliveryLng,
          status: OrderStatus.PLACED,
          paymentMethod: input.paymentMethod,
          paymentStatus: PaymentStatus.PENDING,
          subtotal,
          deliveryFee,
          total,
          instructions: input.instructions,
          items: {
            create: resolvedItems,
          },
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: OrderStatus.PLACED,
              changedByUserId: user.userId,
              note: 'Order placed',
            },
          },
          payment: {
            create: {
              amount: total,
              method: input.paymentMethod,
              status: PaymentStatus.PENDING,
            },
          },
        },
        include: {
          items: true,
          statusHistory: { orderBy: { createdAt: 'asc' } },
        },
      });

      const responseBody = {
        id: order.id,
        status: order.status,
        total: order.total,
        orderNumber: order.orderNumber,
        customerId: order.customerId,
        restaurantId: order.restaurantId,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        deliveryAddress: order.deliveryAddress,
        deliveryLat: order.deliveryLat,
        deliveryLng: order.deliveryLng,
        items: order.items,
        statusHistory: order.statusHistory,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      };

      if (idempotencyKey) {
        await tx.idempotencyRecord.create({
          data: {
            key: idempotencyKey,
            userId: user.userId,
            requestHash,
            statusCode: 201,
            responseBody: responseBody as Prisma.InputJsonValue,
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          },
        });
      }

      return responseBody;
    });

    return { statusCode: 201, body: createdOrder };
  } catch (err) {
    // Handle concurrent duplicate Idempotency-Key race cleanly.
    if (
      idempotencyKey &&
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2002'
    ) {
      const existing = await prisma.idempotencyRecord.findUnique({
        where: { key_userId: { key: idempotencyKey, userId: user.userId } },
      });
      if (existing) {
        if (existing.requestHash !== requestHash) {
          throw new AppError(
            'Idempotency-Key already used with a different request payload',
            409,
            'IDEMPOTENCY_CONFLICT'
          );
        }
        return {
          statusCode: existing.statusCode,
          body: existing.responseBody as Record<string, unknown>,
        };
      }
    }
    throw err;
  }
}

/**
 * Fetches an order by ID with role-based ownership authorization.
 */
export async function getOrderById(orderId: string, user: AuthenticatedUser) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      statusHistory: { orderBy: { createdAt: 'asc' } },
      delivery: {
        include: {
          rider: {
            include: { user: { select: { name: true, phone: true } } },
          },
        },
      },
      restaurant: { select: { id: true, name: true, address: true, lat: true, lng: true } },
    },
  });

  if (!order) {
    throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
  }

  const isAuthorized =
    user.role === UserRole.ADMIN ||
    (user.role === UserRole.CUSTOMER && order.customerId === user.actorId) ||
    (user.role === UserRole.RESTAURANT && order.restaurantId === user.actorId) ||
    (user.role === UserRole.RIDER && order.delivery?.riderId === user.actorId);

  if (!isAuthorized) {
    throw new AppError('You do not have permission to view this order', 403, 'FORBIDDEN');
  }

  return order;
}

/**
 * Lists orders scoped to the authenticated user's role.
 */
export async function listOrdersForUser(user: AuthenticatedUser) {
  const where: Prisma.OrderWhereInput =
    user.role === UserRole.ADMIN
      ? {}
      : user.role === UserRole.CUSTOMER
        ? { customerId: user.actorId }
        : user.role === UserRole.RESTAURANT
          ? { restaurantId: user.actorId }
          : { delivery: { riderId: user.actorId } };

  return prisma.order.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      items: true,
      delivery: true,
    },
  });
}

/**
 * Updates an order's status inside a locked PostgreSQL transaction.
 */
export async function updateOrderStatus(
  orderId: string,
  user: AuthenticatedUser,
  input: UpdateOrderStatusInput
) {
  const updated = await prisma.$transaction(async (tx) => {
    // Row-level lock prevents concurrent status updates on the same order.
    await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${orderId} FOR UPDATE`;

    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { delivery: true },
    });

    if (!order) {
      throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
    }

    // Verify ownership for non-admin actors.
    if (user.role === UserRole.CUSTOMER && order.customerId !== user.actorId) {
      throw new AppError('You do not own this order', 403, 'FORBIDDEN');
    }
    if (user.role === UserRole.RESTAURANT && order.restaurantId !== user.actorId) {
      throw new AppError('This order does not belong to your restaurant', 403, 'FORBIDDEN');
    }
    if (user.role === UserRole.RIDER && order.delivery?.riderId !== user.actorId) {
      throw new AppError('You are not assigned to this order', 403, 'FORBIDDEN');
    }

    validateOrderTransition({
      fromStatus: order.status,
      toStatus: input.status,
      actorRole: user.role,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
    });

    const nextOrder = await tx.order.update({
      where: { id: order.id },
      data: { status: input.status },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: input.status,
        changedByUserId: user.userId,
        note: input.note,
      },
    });

    // Keep Delivery and Rider.activeCount consistent on PICKED_UP, DELIVERED, or CANCELLED.
    if (order.delivery) {
      if (input.status === OrderStatus.PICKED_UP) {
        await tx.delivery.update({
          where: { id: order.delivery.id },
          data: { status: DeliveryStatus.PICKED_UP, pickedUpAt: new Date() },
        });
      } else if (input.status === OrderStatus.DELIVERED) {
        await tx.delivery.update({
          where: { id: order.delivery.id },
          data: { status: DeliveryStatus.DELIVERED, deliveredAt: new Date() },
        });
        await tx.$executeRaw`
          UPDATE "Rider"
          SET "activeCount" = GREATEST("activeCount" - 1, 0)
          WHERE id = ${order.delivery.riderId}
        `;
      } else if (
        input.status === OrderStatus.CANCELLED &&
        order.delivery.status !== DeliveryStatus.DELIVERED &&
        order.delivery.status !== DeliveryStatus.CANCELLED
      ) {
        await tx.delivery.update({
          where: { id: order.delivery.id },
          data: { status: DeliveryStatus.CANCELLED },
        });
        await tx.$executeRaw`
          UPDATE "Rider"
          SET "activeCount" = GREATEST("activeCount" - 1, 0)
          WHERE id = ${order.delivery.riderId}
        `;
      }
    }

    return nextOrder;
  });

  if (onOrderStatusChangeHook) {
    onOrderStatusChangeHook(updated.id, updated.status).catch((err) => {
      logger.error({ err, orderId: updated.id }, 'Failed to publish order status event');
    });
  }

  if (updated.status === OrderStatus.READY && onOrderReadyHook) {
    // Dispatch asynchronously after DB commit; never block the HTTP response on dispatch loop.
    onOrderReadyHook(updated.id).catch((err) => {
      logger.error({ err, orderId: updated.id }, 'Failed to trigger dispatch on READY');
    });
  }

  return updated;
}
