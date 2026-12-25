import { CATEGORIES, INITIAL_REVIEWS, MENU_ITEMS, RESTAURANTS } from '@/data/mockData';
import { DEFAULT_PAGE_SIZE } from '@/lib/constants';
import { sleep } from '@/services';
import type {
  Category,
  MenuItem,
  PaginatedResponse,
  Restaurant,
  RestaurantQueryParams,
  Review,
} from '@/types';

function parseMinMinutes(deliveryTime: string): number {
  const match = deliveryTime.match(/\d+/);
  return match ? Number(match[0]) : 30;
}

export async function fetchCategories(): Promise<Category[]> {
  await sleep(120);
  return CATEGORIES;
}

export async function fetchRestaurants(
  params: RestaurantQueryParams = {}
): Promise<PaginatedResponse<Restaurant>> {
  await sleep(220);

  const {
    q,
    category,
    cuisine,
    minRating,
    pureVeg,
    freeDelivery,
    sortBy = 'popularity',
    page = 1,
    pageSize = DEFAULT_PAGE_SIZE,
  } = params;

  let filtered = RESTAURANTS.filter((r) => r.approvalStatus === 'approved');

  if (q && q.trim()) {
    const query = q.trim().toLowerCase();
    const matchingRestaurantIds = new Set(
      MENU_ITEMS.filter(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          item.category.toLowerCase().includes(query)
      ).map((item) => item.restaurantId)
    );

    filtered = filtered.filter(
      (r) =>
        r.name.toLowerCase().includes(query) ||
        r.cuisine.some((c) => c.toLowerCase().includes(query)) ||
        matchingRestaurantIds.has(r.id)
    );
  }

  if (category && category.trim()) {
    const normalized = category.replace(/-/g, ' ').toLowerCase();
    filtered = filtered.filter((r) =>
      r.cuisine.some((c) => c.toLowerCase().includes(normalized))
    );
  }

  if (cuisine && cuisine !== 'all') {
    filtered = filtered.filter((r) =>
      r.cuisine.some((c) => c.toLowerCase() === cuisine.toLowerCase())
    );
  }

  if (minRating && minRating > 0) {
    filtered = filtered.filter((r) => r.rating >= minRating);
  }

  if (pureVeg) {
    filtered = filtered.filter((r) => Boolean(r.isPureVeg));
  }

  if (freeDelivery) {
    filtered = filtered.filter((r) => r.deliveryFee === 0);
  }

  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'rating':
        return b.rating - a.rating;
      case 'deliveryTime':
        return parseMinMinutes(a.deliveryTime) - parseMinMinutes(b.deliveryTime);
      case 'priceLow':
        return a.priceForTwo - b.priceForTwo;
      case 'priceHigh':
        return b.priceForTwo - a.priceForTwo;
      case 'popularity':
      default:
        return b.reviewCount - a.reviewCount;
    }
  });

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: sorted.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
  };
}

export async function fetchRestaurantByIdOrSlug(idOrSlug: string): Promise<Restaurant | null> {
  await sleep(160);
  return (
    RESTAURANTS.find((r) => r.id === idOrSlug || r.slug === idOrSlug) ?? null
  );
}

export async function fetchMenuItemsByRestaurant(restaurantId: string): Promise<MenuItem[]> {
  await sleep(160);
  return MENU_ITEMS.filter((item) => item.restaurantId === restaurantId);
}

export async function fetchFoodItemById(id: string): Promise<{
  item: MenuItem;
  restaurant: Restaurant;
} | null> {
  await sleep(160);
  const item = MENU_ITEMS.find((m) => m.id === id);
  if (!item) return null;
  const restaurant = RESTAURANTS.find((r) => r.id === item.restaurantId);
  if (!restaurant) return null;
  return { item, restaurant };
}

export async function fetchPopularDishes(limit = 6): Promise<
  Array<{ item: MenuItem; restaurant: Restaurant }>
> {
  await sleep(160);
  return MENU_ITEMS.filter((m) => m.isBestseller && m.isAvailable)
    .slice(0, limit)
    .map((item) => ({
      item,
      restaurant: RESTAURANTS.find((r) => r.id === item.restaurantId)!,
    }))
    .filter((entry) => Boolean(entry.restaurant));
}

export async function fetchRestaurantReviews(restaurantId: string): Promise<Review[]> {
  await sleep(140);
  return INITIAL_REVIEWS.filter((r) => r.restaurantId === restaurantId);
}
