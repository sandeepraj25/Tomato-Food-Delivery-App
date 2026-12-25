import type { Coordinates, ID, ISODateString } from './common';
import type { OrderStatus } from './order';

export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high';

export interface SupportTicket {
  id: ID;
  ticketNumber: string;
  orderId?: ID;
  orderNumber?: string;
  customerName: string;
  customerEmail: string;
  subject: string;
  category: 'delay' | 'refund' | 'cancellation' | 'missing_item' | 'payment' | 'other';
  status: TicketStatus;
  priority: TicketPriority;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export type ChatSender = 'user' | 'assistant' | 'agent' | 'system';

export interface ChatActionCard {
  type: 'order_status' | 'delay_explanation' | 'refund_help' | 'cancel_help' | 'ticket_created';
  title: string;
  subtitle: string;
  orderNumber?: string;
  statusLabel?: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export interface ChatMessage {
  id: ID;
  sender: ChatSender;
  content: string;
  timestamp: ISODateString;
  card?: ChatActionCard;
}

export interface AppNotification {
  id: ID;
  title: string;
  message: string;
  channel: 'customer' | 'restaurant' | 'rider' | 'admin';
  isRead: boolean;
  createdAt: ISODateString;
}

export type TrackingConnectionState =
  | 'connected'
  | 'reconnecting'
  | 'simulated'
  | 'disconnected';

export interface TrackingSnapshot {
  orderId: ID;
  orderNumber: string;
  status: OrderStatus;
  connectionState: TrackingConnectionState;
  restaurantCoords: Coordinates;
  customerCoords: Coordinates;
  riderCoords: Coordinates;
  routePoints: Coordinates[];
  progress: number; // 0 to 1
  etaMinutes: number;
  distanceRemainingKm: number;
  riderName: string;
  riderPhone: string;
  riderRating: number;
  vehicleLabel: string;
  lastUpdatedAt: ISODateString;
}
