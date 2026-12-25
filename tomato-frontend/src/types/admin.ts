import type { ID, ISODateString } from './common';

export interface AdminOverviewMetrics {
  totalCustomers: number;
  totalRestaurants: number;
  totalRiders: number;
  totalOrders: number;
  totalRevenue: number;
  pendingOrders: number;
  deliverySuccessRate: number;
  activeRidersCount: number;
}

export interface RevenueSeriesPoint {
  label: string;
  revenue: number;
  orders: number;
  commission: number;
}

export interface AuditLog {
  id: ID;
  actor: string;
  role: 'admin' | 'restaurant' | 'rider' | 'system';
  action: string;
  entityType: 'order' | 'restaurant' | 'rider' | 'customer' | 'payment' | 'settings';
  entityId: string;
  summary: string;
  createdAt: ISODateString;
}

export interface PlatformSettings {
  platformName: string;
  defaultCommissionPercent: number;
  baseDeliveryFee: number;
  freeDeliveryThreshold: number;
  taxPercent: number;
  supportEmail: string;
  supportPhone: string;
  maintenanceMode: boolean;
  autoAssignRiders: boolean;
}
