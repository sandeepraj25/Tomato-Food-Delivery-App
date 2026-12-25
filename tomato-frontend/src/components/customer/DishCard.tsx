'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Plus, Star } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, VegIndicator } from '@/components/ui';
import { formatCurrency } from '@/lib/formatters';
import { useCartStore } from '@/stores';
import type { MenuItem, Restaurant } from '@/types';
import { CartConflictModal } from './CartConflictModal';

interface DishCardProps {
  item: MenuItem;
  restaurant: Restaurant;
  showRestaurantName?: boolean;
}

export function DishCard({ item, restaurant, showRestaurantName = false }: DishCardProps) {
  const addItem = useCartStore((state) => state.addItem);
  const replaceCartAndAdd = useCartStore((state) => state.replaceCartAndAdd);
  const [conflictRestaurant, setConflictRestaurant] = useState<string | null>(null);

  const hasCustomizations = Boolean(item.customizations && item.customizations.length > 0);

  const buildPayload = () => ({
    menuItemId: item.id,
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    restaurantSlug: restaurant.slug,
    name: item.name,
    image: item.image,
    isVeg: item.isVeg,
    basePrice: item.price,
    quantity: 1,
    customizations: (item.customizations ?? []).flatMap((group) => {
      const def = group.options.find((opt) => opt.isDefault);
      if (!def) return [];
      return [
        {
          groupId: group.id,
          groupTitle: group.title,
          optionIds: [def.id],
          optionLabels: [def.label],
          extraPrice: def.priceDelta,
        },
      ];
    }),
  });

  const handleQuickAdd = () => {
    const result = addItem(buildPayload());
    if (result.ok) {
      toast.success(`${item.name} added to cart`);
    } else {
      setConflictRestaurant(result.conflictRestaurant);
    }
  };

  return (
    <>
      <div className="group flex flex-col justify-between gap-4 rounded-2xl border border-gray-200/90 bg-white p-4 shadow-[var(--shadow-card)] transition hover:border-gray-300 hover:shadow-[var(--shadow-card-hover)] sm:flex-row">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <VegIndicator isVeg={item.isVeg} />
            {item.isBestseller && <Badge variant="warning">Bestseller</Badge>}
            {!item.isAvailable && <Badge variant="neutral">Sold out</Badge>}
          </div>

          <Link href={`/food/${item.id}`} className="block">
            <h3 className="text-base font-bold text-gray-900 transition group-hover:text-tomato-600">
              {item.name}
            </h3>
          </Link>

          {showRestaurantName && (
            <Link
              href={`/restaurants/${restaurant.slug}`}
              className="block text-xs font-medium text-gray-500 hover:text-tomato-600"
            >
              {restaurant.name}
            </Link>
          )}

          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-gray-900">{formatCurrency(item.price)}</span>
            {item.originalPrice && (
              <span className="text-xs text-gray-400 line-through">
                {formatCurrency(item.originalPrice)}
              </span>
            )}
            {item.rating && (
              <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-700">
                <Star className="h-3 w-3 fill-current" />
                {item.rating.toFixed(1)}
                {item.ratingCount ? (
                  <span className="font-normal text-gray-400">({item.ratingCount})</span>
                ) : null}
              </span>
            )}
          </div>

          <p className="line-clamp-2 text-xs leading-relaxed text-gray-500">{item.description}</p>
        </div>

        <div className="relative flex shrink-0 flex-col items-center gap-2 sm:w-32">
          <Link
            href={`/food/${item.id}`}
            className="relative h-28 w-full overflow-hidden rounded-xl bg-gray-100"
          >
            <Image
              src={item.image}
              alt={item.name}
              fill
              sizes="128px"
              className={`object-cover transition duration-300 group-hover:scale-105 ${
                !item.isAvailable ? 'grayscale opacity-70' : ''
              }`}
            />
          </Link>

          {item.isAvailable && restaurant.isOpen ? (
            <Button
              size="sm"
              variant="outline"
              onClick={handleQuickAdd}
              className="-mt-5 w-24 border-tomato-200 bg-white text-tomato-600 shadow-sm hover:bg-tomato-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          ) : (
            <Button size="sm" variant="outline" disabled className="-mt-5 w-24 bg-gray-50">
              Unavailable
            </Button>
          )}

          {hasCustomizations && (
            <Link
              href={`/food/${item.id}`}
              className="text-[11px] font-medium text-gray-400 hover:text-tomato-600"
            >
              Customizable
            </Link>
          )}
        </div>
      </div>

      <CartConflictModal
        open={Boolean(conflictRestaurant)}
        currentRestaurantName={conflictRestaurant ?? ''}
        newRestaurantName={restaurant.name}
        onCancel={() => setConflictRestaurant(null)}
        onReplace={() => {
          replaceCartAndAdd(buildPayload());
          setConflictRestaurant(null);
          toast.success(`Cart updated with ${item.name}`);
        }}
      />
    </>
  );
}
