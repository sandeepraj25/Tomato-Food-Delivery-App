import Image from 'next/image';
import Link from 'next/link';
import { Clock, Leaf } from 'lucide-react';
import { RatingBadge } from '@/components/ui';
import { formatCurrency } from '@/lib/formatters';
import type { Restaurant } from '@/types';

interface RestaurantCardProps {
  restaurant: Restaurant;
}

export default function RestaurantCard({ restaurant }: RestaurantCardProps) {
  return (
    <Link
      href={`/restaurants/${restaurant.slug}`}
      className="group overflow-hidden rounded-2xl border border-gray-200/90 bg-white shadow-[var(--shadow-card)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]"
    >
      {/* Image Container */}
      <div className="relative h-48 w-full overflow-hidden bg-gray-100">
        <Image
          src={restaurant.image}
          alt={restaurant.name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className={`object-cover transition duration-300 group-hover:scale-105 ${
            !restaurant.isOpen ? 'grayscale' : ''
          }`}
        />

        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          {restaurant.isPromoted && (
            <span className="rounded-md bg-gray-900/75 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
              Promoted
            </span>
          )}
          {restaurant.isPureVeg && (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-700/90 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
              <Leaf className="h-3 w-3" />
              Pure Veg
            </span>
          )}
        </div>

        {restaurant.offerText && restaurant.isOpen && (
          <span className="absolute bottom-3 left-3 rounded-lg bg-tomato-600 px-2.5 py-1 text-xs font-bold text-white shadow">
            {restaurant.offerText}
          </span>
        )}

        {!restaurant.isOpen && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900/50">
            <span className="rounded-full bg-white px-3.5 py-1 text-xs font-bold text-gray-900 shadow">
              Currently Closed
            </span>
          </div>
        )}
      </div>

      {/* Details */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate text-lg font-bold text-gray-900 group-hover:text-tomato-600">
            {restaurant.name}
          </h3>
          <RatingBadge rating={restaurant.rating} />
        </div>

        <p className="mt-1 truncate text-sm text-gray-500">
          {restaurant.cuisine.join(', ')}
        </p>

        <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3 text-xs font-medium text-gray-600">
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-gray-400" />
            {restaurant.deliveryTime}
          </span>
          <span>{formatCurrency(restaurant.priceForTwo)} for two</span>
          <span className={restaurant.deliveryFee === 0 ? 'font-semibold text-emerald-700' : ''}>
            {restaurant.deliveryFee === 0
              ? 'Free delivery'
              : `${formatCurrency(restaurant.deliveryFee)} delivery`}
          </span>
        </div>
      </div>
    </Link>
  );
}
