import { apiClient } from '@/lib/api-client';
import type { OrderStatus } from '@/types';
import {
  BackendOrderStatus,
  mapBackendOrderStatus,
  mapFrontendOrderStatus,
} from './adapters';

export interface BackendOrderResponse {
  id: string;
  status: BackendOrderStatus;
  total: number;
  orderNumber: string;
  customerId: string;
  restaurantId: string;
  paymentStatus: string;
  deliveryAddress: string;
  deliveryLat: number;
  deliveryLng: number;
  createdAt: string;
  updatedAt: string;
}

export async function createOrderApi(
  payload: {
    restaurantId: string;
    items: Array<{ menuItemId?: string; name?: string; quantity: number; unitPrice?: number }>;
    deliveryAddress?: string;
    deliveryLat?: number;
    deliveryLng?: number;
    paymentMethod?: 'ONLINE' | 'COD';
    total?: number;
  },
  idempotencyKey: string
) {
  const order = await apiClient.post<BackendOrderResponse>('/api/orders', payload, {
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  return {
    ...order,
    uiStatus: mapBackendOrderStatus(order.status),
  };
}

export async function getOrderApi(orderId: string) {
  const order = await apiClient.get<BackendOrderResponse>(`/api/orders/${orderId}`);
  return {
    ...order,
    uiStatus: mapBackendOrderStatus(order.status),
  };
}

export async function updateOrderStatusApi(orderId: string, nextStatus: OrderStatus, note?: string) {
  const order = await apiClient.post<BackendOrderResponse>(`/api/orders/${orderId}/status`, {
    status: mapFrontendOrderStatus(nextStatus),
    note,
  });
  return {
    ...order,
    uiStatus: mapBackendOrderStatus(order.status),
  };
}
