'use client';

import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, RotateCcw, Leaf, Truck, Star, Utensils } from 'lucide-react';
import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  Pagination,
  Select,
  Skeleton,
} from '@/components/ui';
import RestaurantCard from '@/components/customer/RestaurantCard';
import { useCategoriesQuery, useRestaurantsQuery } from '@/hooks/useCustomerQueries';
import type { RestaurantQueryParams } from '@/types';

const SORT_OPTIONS = [
  { value: 'popularity', label: 'Sort: Popularity' },
  { value: 'rating', label: 'Sort: Highest Rated' },
  { value: 'deliveryTime', label: 'Sort: Fastest Delivery' },
  { value: 'priceLow', label: 'Sort: Price (Low to High)' },
  { value: 'priceHigh', label: 'Sort: Price (High to Low)' },
];

export function RestaurantExplorer() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('q') ?? '');
  const [category, setCategory] = useState(searchParams.get('category') ?? '');
  const [sortBy, setSortBy] = useState<NonNullable<RestaurantQueryParams['sortBy']>>(
    (searchParams.get('sortBy') as RestaurantQueryParams['sortBy']) ?? 'popularity'
  );
  const [pureVeg, setPureVeg] = useState(false);
  const [freeDelivery, setFreeDelivery] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [page, setPage] = useState(1);

  const queryParams = useMemo<RestaurantQueryParams>(
    () => ({
      q: searchInput.trim() || undefined,
      category: category || undefined,
      sortBy,
      pureVeg: pureVeg || undefined,
      freeDelivery: freeDelivery || undefined,
      minRating: minRating || undefined,
      page,
      pageSize: 6,
    }),
    [searchInput, category, sortBy, pureVeg, freeDelivery, minRating, page]
  );

  const { data: categories = [] } = useCategoriesQuery();
  const { data, isLoading, isError, refetch } = useRestaurantsQuery(queryParams);

  const activeFiltersCount = [
    Boolean(searchInput.trim()),
    Boolean(category),
    pureVeg,
    freeDelivery,
    minRating > 0,
  ].filter(Boolean).length;

  const resetFilters = () => {
    setSearchInput('');
    setCategory('');
    setSortBy('popularity');
    setPureVeg(false);
    setFreeDelivery(false);
    setMinRating(0);
    setPage(1);
    router.replace('/restaurants');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">
            Restaurants near you
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {data ? `${data.total} kitchens available` : 'Discover great food around you'}
          </p>
        </div>

        <div className="flex w-full items-center gap-3 sm:w-auto">
          <div className="w-full sm:w-72">
            <Input
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search restaurant or dish..."
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <div className="w-48 shrink-0">
            <Select
              aria-label="Sort restaurants"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as NonNullable<RestaurantQueryParams['sortBy']>);
                setPage(1);
              }}
              options={SORT_OPTIONS}
            />
          </div>
        </div>
      </div>

      {/* Category Chips */}
      <div className="no-scrollbar mb-4 flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => {
            setCategory('');
            setPage(1);
          }}
          className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
            category === ''
              ? 'border-tomato-500 bg-tomato-500 text-white'
              : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
          }`}
        >
          All
        </button>
        {categories.map((cat) => {
          const active = category === cat.slug;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(active ? '' : cat.slug);
                setPage(1);
              }}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                active
                  ? 'border-tomato-500 bg-tomato-500 text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      {/* Filter Toolbar */}
      <div className="mb-8 flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-400">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filters
        </span>

        <button
          type="button"
          onClick={() => {
            setPureVeg((v) => !v);
            setPage(1);
          }}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
            pureVeg
              ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
              : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Leaf className="h-3.5 w-3.5" />
          Pure Veg
        </button>

        <button
          type="button"
          onClick={() => {
            setFreeDelivery((v) => !v);
            setPage(1);
          }}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
            freeDelivery
              ? 'border-tomato-500 bg-tomato-50 text-tomato-700'
              : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Truck className="h-3.5 w-3.5" />
          Free Delivery
        </button>

        <button
          type="button"
          onClick={() => {
            setMinRating((r) => (r === 4.5 ? 0 : 4.5));
            setPage(1);
          }}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
            minRating >= 4.5
              ? 'border-amber-500 bg-amber-50 text-amber-800'
              : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Star className="h-3.5 w-3.5" />
          Rating 4.5+
        </button>

        {activeFiltersCount > 0 && (
          <Button variant="ghost" size="sm" onClick={resetFilters} className="text-tomato-600">
            <RotateCcw className="h-3.5 w-3.5" />
            Clear all ({activeFiltersCount})
          </Button>
        )}
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4">
              <Skeleton className="h-44 w-full" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<Utensils className="h-6 w-6" />}
          title="No restaurants match your filters"
          description="Try removing a filter or searching for another cuisine or dish."
          action={
            <Button onClick={resetFilters} variant="primary" size="sm">
              Reset filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((restaurant) => (
              <RestaurantCard key={restaurant.id} restaurant={restaurant} />
            ))}
          </div>

          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            onPageChange={(nextPage) => {
              setPage(nextPage);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="mt-10"
          />
        </>
      )}
    </div>
  );
}
