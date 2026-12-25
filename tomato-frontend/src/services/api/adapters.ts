import { setAuthTokenProvider } from '@/lib/api-client';
import type { DeliveryOffer, OrderStatus } from '@/types';

export type BackendOrderStatus =
  | 'PLACED'
  | 'ACCEPTED'
  | 'READY'
  | 'PICKED_UP'
  | 'DELIVERED'
  | 'CANCELLED';

const STATUS_TO_FRONTEND: Record<BackendOrderStatus, OrderStatus> = {
  PLACED: 'pending',
  ACCEPTED: 'confirmed',
  READY: 'ready_for_pickup',
  PICKED_UP: 'picked_up',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
};

const STATUS_TO_BACKEND: Record<OrderStatus, BackendOrderStatus> = {
  pending: 'PLACED',
  confirmed: 'ACCEPTED',
  preparing: 'ACCEPTED',
  ready_for_pickup: 'READY',
  picked_up: 'PICKED_UP',
  out_for_delivery: 'PICKED_UP',
  delivered: 'DELIVERED',
  cancelled: 'CANCELLED',
};

export function mapBackendOrderStatus(status: BackendOrderStatus): OrderStatus {
  return STATUS_TO_FRONTEND[status] ?? 'pending';
}

export function mapFrontendOrderStatus(status: OrderStatus): BackendOrderStatus {
  return STATUS_TO_BACKEND[status] ?? 'PLACED';
}

export interface BackendOfferItem {
  offer_id: string;
  order_id: string;
  order_number?: string;
  restaurant_name?: string;
  restaurant_address?: string;
  delivery_address?: string;
  expires_at?: string;
  status?: string;
}

export function mapBackendOfferToFrontend(item: BackendOfferItem): DeliveryOffer {
  const expiresInSeconds = item.expires_at
    ? Math.max(0, Math.floor((new Date(item.expires_at).getTime() - Date.now()) / 1000))
    : 30;

  return {
    id: item.offer_id,
    orderId: item.order_id,
    orderNumber: item.order_number ?? item.order_id,
    restaurantName: item.restaurant_name ?? 'Restaurant',
    restaurantAddress: item.restaurant_address ?? '',
    customerArea: item.delivery_address ?? '',
    pickupDistanceKm: 1.5,
    deliveryDistanceKm: 3.0,
    estimatedEarnings: 45,
    itemsCount: 1,
    expiresInSeconds,
    status: (item.status?.toLowerCase() as DeliveryOffer['status']) ?? 'pending',
  };
}

const TOKEN_STORAGE_KEY = 'tomato_jwt_token';

export function getStoredJwtToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredJwtToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

setAuthTokenProvider(() => getStoredJwtToken());
