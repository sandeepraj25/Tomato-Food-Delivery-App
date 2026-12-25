import type { OrderStatus } from '@/types/order';
import type { UserRole } from '@/types/user';

export const APP_NAME = 'Tomato';
export const CURRENCY_SYMBOL = '₹';
export const DEFAULT_CITY = 'New Delhi';
export const TAX_RATE = 0.05; // 5% GST on food orders
export const PLATFORM_FEE = 5; // Fixed ₹5 platform fee
export const FREE_DELIVERY_THRESHOLD = 499;
export const DEFAULT_PAGE_SIZE = 9;

export const SUPPORTED_CITIES = [
  { name: 'New Delhi', area: 'Connaught Place, Sector 1' },
  { name: 'Bengaluru', area: 'Indiranagar, 100 Feet Road' },
  { name: 'Mumbai', area: 'Bandra West, Linking Road' },
  { name: 'Hyderabad', area: 'Jubilee Hills, Road No. 36' },
  { name: 'Pune', area: 'Koregaon Park, Lane 7' },
] as const;

export const ROLE_LABELS: Record<UserRole, string> = {
  customer: 'Customer',
  restaurant: 'Restaurant Partner',
  rider: 'Delivery Rider',
  admin: 'Super Admin',
};

export interface StatusMeta {
  label: string;
  description: string;
  variant: 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'tomato';
}

export const ORDER_STATUS_META: Record<OrderStatus, StatusMeta> = {
  pending: {
    label: 'Order Placed',
    description: 'Waiting for the restaurant to confirm your order.',
    variant: 'warning',
  },
  confirmed: {
    label: 'Confirmed',
    description: 'The restaurant accepted your order.',
    variant: 'info',
  },
  preparing: {
    label: 'Preparing',
    description: 'The kitchen is freshly preparing your meal.',
    variant: 'warning',
  },
  ready_for_pickup: {
    label: 'Ready for Pickup',
    description: 'Packed and waiting for a delivery partner.',
    variant: 'info',
  },
  picked_up: {
    label: 'Picked Up',
    description: 'Your rider has picked up the order from the restaurant.',
    variant: 'info',
  },
  out_for_delivery: {
    label: 'Out for Delivery',
    description: 'Your rider is on the way to your address.',
    variant: 'tomato',
  },
  delivered: {
    label: 'Delivered',
    description: 'Enjoy your meal!',
    variant: 'success',
  },
  cancelled: {
    label: 'Cancelled',
    description: 'This order was cancelled.',
    variant: 'danger',
  },
};

export const ORDER_FLOW_STEPS: OrderStatus[] = [
  'pending',
  'confirmed',
  'preparing',
  'ready_for_pickup',
  'picked_up',
  'out_for_delivery',
  'delivered',
];

export const MOCK_COUPONS = [
  {
    code: 'TOMATO50',
    description: '50% off up to ₹100 on orders above ₹199',
    discountType: 'percent' as const,
    value: 50,
    maxDiscount: 100,
    minOrder: 199,
  },
  {
    code: 'SAVE120',
    description: 'Flat ₹120 off on orders above ₹449',
    discountType: 'flat' as const,
    value: 120,
    maxDiscount: 120,
    minOrder: 449,
  },
  {
    code: 'FREEDEL',
    description: 'Free delivery on orders above ₹149',
    discountType: 'free_delivery' as const,
    value: 0,
    maxDiscount: 60,
    minOrder: 149,
  },
] as const;
