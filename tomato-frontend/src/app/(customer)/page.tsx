import Link from 'next/link';
import { ArrowRight, Tag, Sparkles } from 'lucide-react';
import HomeSearch from '@/components/customer/HomeSearch';
import CategoryRail from '@/components/customer/CategoryRail';
import RestaurantCard from '@/components/customer/RestaurantCard';
import { DishCard } from '@/components/customer/DishCard';
import { CATEGORIES, MENU_ITEMS, RESTAURANTS } from '@/data/mockData';
import { MOCK_COUPONS } from '@/lib/constants';

export default function HomePage() {
  const recommended = RESTAURANTS.filter((r) => r.approvalStatus === 'approved' && r.rating >= 4.5).slice(0, 3);
  const featured = RESTAURANTS.filter((r) => r.approvalStatus === 'approved').slice(0, 6);
  const popularDishes = MENU_ITEMS.filter((m) => m.isBestseller && m.isAvailable)
    .slice(0, 4)
    .map((item) => ({
      item,
      restaurant: RESTAURANTS.find((r) => r.id === item.restaurantId)!,
    }))
    .filter((entry) => Boolean(entry.restaurant));

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-tomato-500 px-4 py-16 text-center text-white sm:py-20">
        <div className="mx-auto max-w-4xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5" />
            Fast local delivery across New Delhi
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Craving something delicious?
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-base text-tomato-50 sm:text-lg">
            Order from top local restaurants, customize every dish, and track your delivery live.
          </p>
          <div className="mt-8">
            <HomeSearch />
          </div>
        </div>
      </section>

      {/* Food Categories */}
      <CategoryRail categories={CATEGORIES} />

      {/* Special Offers */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">Special offers for you</h2>
            <p className="mt-0.5 text-sm text-gray-500">Use these codes in your cart or checkout</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {MOCK_COUPONS.map((coupon) => (
            <Link
              key={coupon.code}
              href="/restaurants"
              className="group flex items-center justify-between rounded-2xl border border-tomato-100 bg-tomato-50/70 p-5 transition hover:border-tomato-300 hover:bg-tomato-50"
            >
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-tomato-500 px-2.5 py-0.5 text-xs font-bold tracking-wide text-white">
                  <Tag className="h-3 w-3" />
                  {coupon.code}
                </span>
                <p className="pt-1 text-sm font-semibold text-gray-900">{coupon.description}</p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-tomato-500 transition group-hover:translate-x-1" />
            </Link>
          ))}
        </div>
      </section>

      {/* Recommended Restaurants */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">Top-rated picks</h2>
            <p className="mt-1 text-sm text-gray-500">Highest rated kitchens loved by customers</p>
          </div>
          <Link
            href="/restaurants?sortBy=rating"
            className="inline-flex items-center gap-1 text-sm font-semibold text-tomato-600 hover:text-tomato-700"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {recommended.map((restaurant) => (
            <RestaurantCard key={restaurant.id} restaurant={restaurant} />
          ))}
        </div>
      </section>

      {/* Popular Dishes */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">Popular dishes</h2>
            <p className="mt-1 text-sm text-gray-500">Add bestsellers directly to your cart</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {popularDishes.map(({ item, restaurant }) => (
            <DishCard key={item.id} item={item} restaurant={restaurant} showRestaurantName />
          ))}
        </div>
      </section>

      {/* Featured Restaurants */}
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">
              Featured restaurants near you
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Handpicked favorites with fast delivery
            </p>
          </div>
          <Link
            href="/restaurants"
            className="inline-flex items-center gap-1 text-sm font-semibold text-tomato-600 hover:text-tomato-700"
          >
            Explore all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((restaurant) => (
            <RestaurantCard key={restaurant.id} restaurant={restaurant} />
          ))}
        </div>
      </section>
    </div>
  );
}
