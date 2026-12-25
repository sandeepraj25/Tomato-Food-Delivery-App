import type { Coordinates, ID, ISODateString } from './common';

export type RiderStatus = 'online' | 'busy' | 'offline';

export interface RiderDocument {
  id: ID;
  type: 'Driving License' | 'Vehicle RC' | 'Aadhaar / ID' | 'Insurance';
  status: 'verified' | 'pending' | 'expired';
  expiresAt?: ISODateString;
}

export interface Rider {
  id: ID;
  name: string;
  phone: string;
  email: string;
  avatarUrl?: string;
  vehicleType: 'Bike' | 'Scooter' | 'EV Bike' | 'Bicycle';
  vehicleNumber: string;
  status: RiderStatus;
  rating: number;
  totalDeliveries: number;
  todayDeliveries: number;
  todayEarnings: number;
  capacityUsed: number;
  capacityMax: number;
  currentOrderId?: ID;
  location: Coordinates;
  zone: string;
  joinedAt: ISODateString;
  documents: RiderDocument[];
}

export interface DeliveryOffer {
  id: ID;
  orderId: ID;
  orderNumber: string;
  restaurantName: string;
  restaurantAddress: string;
  customerArea: string;
  pickupDistanceKm: number;
  deliveryDistanceKm: number;
  estimatedEarnings: number;
  tipEstimate?: number;
  itemsCount: number;
  expiresInSeconds: number;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
}

export interface RiderEarningsPoint {
  label: string;
  earnings: number;
  deliveries: number;
}
