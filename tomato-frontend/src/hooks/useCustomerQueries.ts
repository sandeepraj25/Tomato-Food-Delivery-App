'use client';

import { useQuery } from '@tanstack/react-query';
import {
  fetchCategories,
  fetchFoodItemById,
  fetchMenuItemsByRestaurant,
  fetchPopularDishes,
  fetchRestaurantByIdOrSlug,
  fetchRestaurantReviews,
  fetchRestaurants,
} from '@/services/mock/customer.service';
import type { RestaurantQueryParams } from '@/types';

export const customerKeys = {
  all: ['customer'] as const,
  categories: () => [...customerKeys.all, 'categories'] as const,
  restaurants: (params: RestaurantQueryParams) =>
    [...customerKeys.all, 'restaurants', params] as const,
  restaurant: (idOrSlug: string) => [...customerKeys.all, 'restaurant', idOrSlug] as const,
  menu: (restaurantId: string) => [...customerKeys.all, 'menu', restaurantId] as const,
  food: (id: string) => [...customerKeys.all, 'food', id] as const,
  popularDishes: () => [...customerKeys.all, 'popularDishes'] as const,
  reviews: (restaurantId: string) => [...customerKeys.all, 'reviews', restaurantId] as const,
};

export function useCategoriesQuery() {
  return useQuery({
    queryKey: customerKeys.categories(),
    queryFn: fetchCategories,
  });
}

export function useRestaurantsQuery(params: RestaurantQueryParams) {
  return useQuery({
    queryKey: customerKeys.restaurants(params),
    queryFn: () => fetchRestaurants(params),
  });
}

export function useRestaurantQuery(idOrSlug: string) {
  return useQuery({
    queryKey: customerKeys.restaurant(idOrSlug),
    queryFn: () => fetchRestaurantByIdOrSlug(idOrSlug),
    enabled: Boolean(idOrSlug),
  });
}

export function useMenuItemsQuery(restaurantId: string | undefined) {
  return useQuery({
    queryKey: customerKeys.menu(restaurantId ?? ''),
    queryFn: () => fetchMenuItemsByRestaurant(restaurantId!),
    enabled: Boolean(restaurantId),
  });
}

export function useFoodItemQuery(id: string) {
  return useQuery({
    queryKey: customerKeys.food(id),
    queryFn: () => fetchFoodItemById(id),
    enabled: Boolean(id),
  });
}

export function usePopularDishesQuery(limit = 6) {
  return useQuery({
    queryKey: customerKeys.popularDishes(),
    queryFn: () => fetchPopularDishes(limit),
  });
}

export function useRestaurantReviewsQuery(restaurantId: string | undefined) {
  return useQuery({
    queryKey: customerKeys.reviews(restaurantId ?? ''),
    queryFn: () => fetchRestaurantReviews(restaurantId!),
    enabled: Boolean(restaurantId),
  });
}
