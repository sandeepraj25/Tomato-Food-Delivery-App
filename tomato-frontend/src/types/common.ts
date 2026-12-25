export type ID = string;
export type ISODateString = string;

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export type SortOrder = 'asc' | 'desc';

export type BadgeVariant = 'neutral' | 'tomato' | 'success' | 'warning' | 'info' | 'danger';
