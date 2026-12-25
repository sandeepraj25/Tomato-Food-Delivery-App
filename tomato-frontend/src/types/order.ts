import type { ID, ISODateString } from './common';
import type { Address } from './user';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready_for_pickup'
  | 'picked_up'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'cod';
export type PaymentStatus = 'pending' | 'processing' | 'paid' | 'failed' | 'refunded';

export interface SelectedCustomization {
  groupId: ID;
  groupTitle: string;
  optionIds: ID[];
  optionLabels: string[];
  extraPrice: number;
}

export interface CartItem {
  cartKey: string; // unique per menuItemId + customization signature
  menuItemId: ID;
  restaurantId: ID;
  restaurantName: string;
  restaurantSlug: string;
  name: string;
  image: string;
  isVeg: boolean;
  unitPrice: number;
  quantity: number;
  customizations: SelectedCustomization[];
}

export interface CartSummary {
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  platformFee: number;
  taxes: number;
  discount: number;
  total: number;
}

export interface OrderTimelineEvent {
  status: OrderStatus;
  label: string;
  timestamp: ISODateString;
  note?: string;
}

export interface OrderItem {
  menuItemId: ID;
  name: string;
  isVeg: boolean;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  customizationsSummary?: string;
}

export interface Order {
  id: ID;
  orderNumber: string;
  customerId: ID;
  customerName: string;
  customerPhone: string;
  restaurantId: ID;
  restaurantName: string;
  restaurantSlug: string;
  restaurantImage: string;
  restaurantAddress: string;
  riderId?: ID;
  riderName?: string;
  riderPhone?: string;
  items: OrderItem[];
  address: Address;
  deliveryInstructions?: string;
  couponCode?: string;
  subtotal: number;
  deliveryFee: number;
  platformFee: number;
  taxes: number;
  discount: number;
  total: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  estimatedMinutes: number;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  timeline: OrderTimelineEvent[];
}

export interface PaymentTransaction {
  id: ID;
  orderId: ID;
  orderNumber: string;
  customerName: string;
  restaurantName: string;
  amount: number;
  platformCommission: number;
  method: PaymentMethod;
  status: PaymentStatus;
  referenceId: string;
  createdAt: ISODateString;
}

export interface RefundRequest {
  id: ID;
  transactionId: ID;
  orderId: ID;
  orderNumber: string;
  customerName: string;
  amount: number;
  reason: string;
  status: 'requested' | 'approved' | 'rejected' | 'processed';
  createdAt: ISODateString;
}
