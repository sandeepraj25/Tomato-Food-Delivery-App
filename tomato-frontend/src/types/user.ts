import type { Coordinates, ID, ISODateString } from './common';

export type UserRole = 'customer' | 'restaurant' | 'rider' | 'admin';

export interface Address {
  id: ID;
  label: 'Home' | 'Work' | 'Other';
  recipientName: string;
  phone: string;
  street: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  coordinates: Coordinates;
  isDefault: boolean;
}

export interface Customer {
  id: ID;
  name: string;
  email: string;
  phone: string;
  avatarUrl?: string;
  status: 'active' | 'blocked';
  totalOrders: number;
  totalSpent: number;
  joinedAt: ISODateString;
  addresses: Address[];
}

/**
 * Frontend demo session only — NOT real authentication or security.
 * Replace with JWT / HttpOnly cookie session once the backend is connected.
 */
export interface AuthSession {
  userId: ID;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatarUrl?: string;
}
