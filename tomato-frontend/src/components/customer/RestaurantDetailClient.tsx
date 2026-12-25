'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  Clock,
  MapPin,
  Phone,
  Search,
  ShoppingBag,
  Leaf,
  Tag,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  RatingBadge,
  Skeleton,
  Tabs,
} from '@/components/ui';
import { DishCard } from '@/components/customer/DishCard';
import {
  useMenuItemsQuery,
  useRestaurantQuery,
  useRestaurantReviewsQuery,
} from '@/hooks/useCustomerQueries';
import { useHydrated } from '@/hooks/useHydrated';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { useCartStore } from '@/stores';

export function RestaurantDetailClient({ idOrSlug }: { idOrSlug: string }) {
  const hydrated = useHydrated();
  const [activeTab, setActiveTab] = useState<'menu' | 'reviews' | 'info'>('menu');
  const [menuSearch, setMenuSearch] = useState('');
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'nonveg'>('all');

  const { data: restaurant, isLoading } = useRestaurantQuery(idOrSlug);
  const { data: menuItems = [], isLoading: menuLoading } = useMenuItemsQuery(restaurant?.id);
  const { data: reviews = [] } = useRestaurantReviewsQuery(restaurant?.id);

  const cartItems = useCartStore((state) => state.items);
  const cartRestaurantId = useCartStore((state) => state.restaurantId);
  const cartCount = hydrated ? cartItems.reduce((s, i) => s + i.quantity, 0) : 0;
  const cartTotal = hydrated ? cartItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0) : 0;

  const groupedMenu = useMemo(() => {
    const filtered = menuItems.filter((item) => {
      if (dietFilter === 'veg' && !item.isVeg) return false;
      if (dietFilter === 'nonveg' && item.isVeg) return false;
      if (menuSearch.trim()) {
        const q = menuSearch.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const groups = new Map<string, typeof filtered>();
    for (const item of filtered) {
      const list = groups.get(item.category) ?? [];
      list.push(item);
      groups.set(item.category, list);
    }
    return Array.from(groups.entries());
  }, [menuItems, dietFilter, menuSearch]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-64 w-full rounded-3xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="Restaurant not found"
          description="We could not find the kitchen you were looking for."
          action={
            <Link href="/restaurants">
              <Button>Browse restaurants</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <Link
        href="/restaurants"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-tomato-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to restaurants
      </Link>

      {/* Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-gray-200 bg-gray-900">
        <div className="relative h-56 w-full sm:h-72">
          <Image
            src={restaurant.bannerImage ?? restaurant.image}
            alt={restaurant.name}
            fill
            priority
            sizes="(max-width: 1152px) 100vw, 1152px"
            className="object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-5 text-white sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            {restaurant.isPureVeg && (
              <Badge variant="success" className="border-0 bg-emerald-600 text-white">
                <Leaf className="h-3 w-3" />
                Pure Veg
              </Badge>
            )}
            <Badge
              variant={restaurant.isOpen ? 'success' : 'danger'}
              className="border-0"
              dot
            >
              {restaurant.isOpen ? 'Open Now' : 'Currently Closed'}
            </Badge>
            {restaurant.offerText && (
              <Badge variant="tomato" className="border-0 bg-tomato-500 text-white">
                <Tag className="h-3 w-3" />
                {restaurant.offerText}
              </Badge>
            )}
          </div>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-extrabold sm:text-4xl">{restaurant.name}</h1>
              <p className="mt-1 text-sm text-gray-200">{restaurant.cuisine.join(' · ')}</p>
            </div>
            <RatingBadge rating={restaurant.rating} count={restaurant.reviewCount} size="md" className="text-white [&>span:last-child]:text-gray-200" />
          </div>
        </div>
      </div>

      {/* Meta strip */}
      <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-[var(--shadow-card)] sm:grid-cols-4">
        <div className="flex items-center gap-2.5 text-sm">
          <Clock className="h-4 w-4 text-tomato-500" />
          <div>
            <p className="text-xs text-gray-500">Delivery</p>
            <p className="font-semibold text-gray-900">{restaurant.deliveryTime}</p>
          </div>
        </div>
        <div className="text-sm">
          <p className="text-xs text-gray-500">Delivery Fee</p>
          <p className="font-semibold text-gray-900">
            {restaurant.deliveryFee === 0 ? 'FREE' : formatCurrency(restaurant.deliveryFee)}
          </p>
        </div>
        <div className="text-sm">
          <p className="text-xs text-gray-500">Minimum Order</p>
          <p className="font-semibold text-gray-900">{formatCurrency(restaurant.minOrder)}</p>
        </div>
        <div className="text-sm">
          <p className="text-xs text-gray-500">Price for Two</p>
          <p className="font-semibold text-gray-900">{formatCurrency(restaurant.priceForTwo)}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6">
        <Tabs
          variant="underline"
          value={activeTab}
          onChange={setActiveTab}
          items={[
            { value: 'menu', label: 'Menu', count: menuItems.length },
            { value: 'reviews', label: 'Reviews', count: reviews.length },
            { value: 'info', label: 'Restaurant Info' },
          ]}
        />
      </div>

      {/* Tab Content */}
      {activeTab === 'menu' && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:max-w-sm">
              <Input
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Search dishes in menu..."
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>

            <div className="flex items-center gap-2">
              {(['all', 'veg', 'nonveg'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setDietFilter(type)}
                  className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                    dietFilter === type
                      ? type === 'veg'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : type === 'nonveg'
                        ? 'border-red-600 bg-red-50 text-red-700'
                        : 'border-gray-900 bg-gray-900 text-white'
                      : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {type === 'all' ? 'All Items' : type === 'veg' ? 'Veg Only' : 'Non-Veg'}
                </button>
              ))}
            </div>
          </div>

          {menuLoading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-36 w-full" />
              ))}
            </div>
          ) : groupedMenu.length === 0 ? (
            <EmptyState
              icon={<Search className="h-6 w-6" />}
              title="No dishes found"
              description="Try clearing your menu search or dietary filter."
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setMenuSearch('');
                    setDietFilter('all');
                  }}
                >
                  Show full menu
                </Button>
              }
            />
          ) : (
            <div className="space-y-8">
              {groupedMenu.map(([category, items]) => (
                <section key={category} className="space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                    <h2 className="text-lg font-bold text-gray-900">
                      {category}{' '}
                      <span className="text-sm font-normal text-gray-400">({items.length})</span>
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {items.map((item) => (
                      <DishCard key={item.id} item={item} restaurant={restaurant} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'reviews' && (
        <div className="mt-6 space-y-4">
          {reviews.length === 0 ? (
            <EmptyState
              icon={<Search className="h-6 w-6" />}
              title="No reviews yet"
              description="Be the first to review this restaurant after ordering!"
            />
          ) : (
            reviews.map((review) => (
              <Card key={review.id}>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-gray-900">{review.customerName}</p>
                      <p className="text-xs text-gray-500">{formatDate(review.createdAt)}</p>
                    </div>
                    <RatingBadge rating={review.rating} />
                  </div>
                  <p className="text-sm leading-relaxed text-gray-700">{review.comment}</p>
                  {review.reply && (
                    <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                      <p className="text-xs font-bold text-gray-700">Reply from {restaurant.name}</p>
                      <p className="mt-0.5 text-xs text-gray-600">{review.reply}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {activeTab === 'info' && (
        <Card className="mt-6">
          <CardContent className="space-y-4">
            {restaurant.description && (
              <div>
                <h3 className="text-sm font-bold text-gray-900">About</h3>
                <p className="mt-1 text-sm text-gray-600">{restaurant.description}</p>
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 border-t border-gray-100 pt-4 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 text-tomato-500" />
                <div>
                  <p className="text-xs font-semibold text-gray-500">Address</p>
                  <p className="text-sm text-gray-900">
                    {restaurant.address}, {restaurant.city}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 text-tomato-500" />
                <div>
                  <p className="text-xs font-semibold text-gray-500">Phone</p>
                  <p className="text-sm text-gray-900">{restaurant.phone}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Floating Cart Bar when items from this restaurant are in cart */}
      {cartCount > 0 && cartRestaurantId === restaurant.id && (
        <div className="fixed bottom-4 left-4 right-4 z-30 mx-auto max-w-2xl">
          <Link
            href="/cart"
            className="flex items-center justify-between rounded-2xl bg-tomato-500 px-5 py-3.5 text-white shadow-[var(--shadow-floating)] transition hover:bg-tomato-600"
          >
            <div className="flex items-center gap-3">
              <ShoppingBag className="h-5 w-5" />
              <span className="text-sm font-bold">
                {cartCount} {cartCount === 1 ? 'item' : 'items'} · {formatCurrency(cartTotal)}
              </span>
            </div>
            <span className="text-sm font-bold">View Cart →</span>
          </Link>
        </div>
      )}
    </div>
  );
}
