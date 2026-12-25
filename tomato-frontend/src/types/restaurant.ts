import type { Coordinates, ID, ISODateString } from './common';

export interface Category {
  id: ID;
  name: string;
  slug: string;
  image: string;
}

export interface CustomizationOption {
  id: ID;
  label: string;
  priceDelta: number;
  isDefault?: boolean;
}

export interface CustomizationGroup {
  id: ID;
  title: string;
  required: boolean;
  selectionType: 'single' | 'multiple';
  options: CustomizationOption[];
}

export interface MenuItem {
  id: ID;
  restaurantId: ID;
  category: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  image: string;
  isVeg: boolean;
  isBestseller?: boolean;
  isAvailable: boolean;
  rating?: number;
  ratingCount?: number;
  prepTimeMinutes?: number;
  customizations?: CustomizationGroup[];
}

export interface OpeningHours {
  day: string;
  open: string;
  close: string;
  isClosed?: boolean;
}

export interface RestaurantOffer {
  id: ID;
  restaurantId: ID;
  code: string;
  title: string;
  description: string;
  discountPercent?: number;
  flatDiscount?: number;
  minOrder: number;
  validUntil: ISODateString;
  isActive: boolean;
}

export interface Restaurant {
  id: ID;
  slug: string;
  name: string;
  description?: string;
  cuisine: string[];
  rating: number;
  reviewCount: number;
  deliveryTime: string;
  prepTimeMinutes: number;
  deliveryFee: number;
  minOrder: number;
  priceForTwo: number;
  image: string;
  bannerImage?: string;
  address: string;
  city: string;
  phone: string;
  email?: string;
  coordinates: Coordinates;
  isOpen: boolean;
  isPromoted?: boolean;
  isPureVeg?: boolean;
  offerText?: string;
  approvalStatus: 'approved' | 'pending' | 'suspended';
  openingHours?: OpeningHours[];
}

export interface Review {
  id: ID;
  restaurantId: ID;
  customerName: string;
  rating: number;
  comment: string;
  orderId: ID;
  createdAt: ISODateString;
  reply?: string;
}

export interface RestaurantQueryParams {
  q?: string;
  category?: string;
  cuisine?: string;
  minRating?: number;
  pureVeg?: boolean;
  freeDelivery?: boolean;
  sortBy?: 'rating' | 'deliveryTime' | 'priceLow' | 'priceHigh' | 'popularity';
  page?: number;
  pageSize?: number;
}
