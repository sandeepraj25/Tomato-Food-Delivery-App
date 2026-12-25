import { OrderStatus, PaymentMethod } from '@prisma/client';
import { z } from 'zod';

export const createOrderItemSchema = z.object({
  menuItemId: z.string().min(1).optional(),
  name: z.string().min(1).optional(),
  quantity: z.number().int().positive().max(50),
  unitPrice: z.number().int().nonnegative().optional(),
});

export const createOrderSchema = z.object({
  restaurantId: z.string().min(1),
  addressId: z.string().min(1).optional(),
  deliveryAddress: z.string().min(1).max(500).optional(),
  deliveryLat: z.number().min(-90).max(90).optional(),
  deliveryLng: z.number().min(-180).max(180).optional(),
  paymentMethod: z.nativeEnum(PaymentMethod).default(PaymentMethod.ONLINE),
  instructions: z.string().max(500).optional(),
  total: z.number().int().positive().optional(),
  items: z.array(createOrderItemSchema).min(1),
});

export const updateOrderStatusSchema = z.object({
  status: z.nativeEnum(OrderStatus),
  note: z.string().max(300).optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
