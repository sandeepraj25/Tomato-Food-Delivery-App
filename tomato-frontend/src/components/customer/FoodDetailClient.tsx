'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Clock, Minus, Plus, ShoppingBag, Star } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Card, CardContent, EmptyState, Skeleton, VegIndicator } from '@/components/ui';
import { CartConflictModal } from '@/components/customer/CartConflictModal';
import { useFoodItemQuery } from '@/hooks/useCustomerQueries';
import { formatCurrency } from '@/lib/formatters';
import { useCartStore } from '@/stores';
import type { CustomizationGroup, SelectedCustomization } from '@/types';

function getDefaultOptionIds(group: CustomizationGroup): string[] {
  const defaults = group.options.filter((opt) => opt.isDefault).map((opt) => opt.id);
  if (defaults.length > 0) return defaults;
  if (group.required && group.selectionType === 'single' && group.options[0]) {
    return [group.options[0].id];
  }
  return [];
}

export function FoodDetailClient({ id }: { id: string }) {
  const router = useRouter();
  const { data, isLoading } = useFoodItemQuery(id);
  const addItem = useCartStore((state) => state.addItem);
  const replaceCartAndAdd = useCartStore((state) => state.replaceCartAndAdd);

  const [quantity, setQuantity] = useState(1);
  const [userOverrides, setUserOverrides] = useState<Record<string, string[]>>({});
  const [conflictRestaurant, setConflictRestaurant] = useState<string | null>(null);

  const effectiveSelected = useMemo<Record<string, string[]>>(() => {
    if (!data?.item.customizations) return {};
    const result: Record<string, string[]> = {};
    for (const group of data.item.customizations) {
      result[group.id] = userOverrides[group.id] ?? getDefaultOptionIds(group);
    }
    return result;
  }, [data, userOverrides]);

  const customizationsSummary = useMemo<SelectedCustomization[]>(() => {
    if (!data?.item.customizations) return [];
    return data.item.customizations
      .map((group) => {
        const ids = effectiveSelected[group.id] ?? [];
        if (ids.length === 0) return null;
        const chosenOptions = group.options.filter((o) => ids.includes(o.id));
        return {
          groupId: group.id,
          groupTitle: group.title,
          optionIds: chosenOptions.map((o) => o.id),
          optionLabels: chosenOptions.map((o) => o.label),
          extraPrice: chosenOptions.reduce((sum, o) => sum + o.priceDelta, 0),
        };
      })
      .filter((entry): entry is SelectedCustomization => entry !== null);
  }, [data, effectiveSelected]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <Skeleton className="h-80 w-full rounded-3xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" />}
          title="Dish not found"
          description="This item may have been removed from the menu."
          action={
            <Link href="/restaurants">
              <Button>Browse restaurants</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const { item, restaurant } = data;
  const extraPrice = customizationsSummary.reduce((sum, c) => sum + c.extraPrice, 0);
  const unitPrice = item.price + extraPrice;
  const totalPrice = unitPrice * quantity;

  const toggleOption = (group: CustomizationGroup, optionId: string) => {
    setUserOverrides((prev) => {
      const current = prev[group.id] ?? getDefaultOptionIds(group);
      if (group.selectionType === 'single') {
        return { ...prev, [group.id]: [optionId] };
      }
      return {
        ...prev,
        [group.id]: current.includes(optionId)
          ? current.filter((x) => x !== optionId)
          : [...current, optionId],
      };
    });
  };

  const payload = {
    menuItemId: item.id,
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    restaurantSlug: restaurant.slug,
    name: item.name,
    image: item.image,
    isVeg: item.isVeg,
    basePrice: item.price,
    quantity,
    customizations: customizationsSummary,
  };

  const handleAddToCart = () => {
    const result = addItem(payload);
    if (result.ok) {
      toast.success(`Added ${quantity}× ${item.name} to cart`);
      router.push('/cart');
    } else {
      setConflictRestaurant(result.conflictRestaurant);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href={`/restaurants/${restaurant.slug}`}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-tomato-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to {restaurant.name}
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <div className="relative h-72 w-full overflow-hidden rounded-3xl border border-gray-200 bg-gray-100 sm:h-96">
            <Image
              src={item.image}
              alt={item.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 400px"
              className="object-cover"
            />
          </div>
        </div>

        <div className="space-y-6 lg:col-span-3">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <VegIndicator isVeg={item.isVeg} />
              {item.isBestseller && <Badge variant="warning">Bestseller</Badge>}
              <Badge variant="neutral">{item.category}</Badge>
            </div>

            <h1 className="text-2xl font-extrabold text-gray-900 sm:text-3xl">{item.name}</h1>

            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="text-xl font-extrabold text-gray-900">
                {formatCurrency(item.price)}
              </span>
              {item.originalPrice && (
                <span className="text-sm text-gray-400 line-through">
                  {formatCurrency(item.originalPrice)}
                </span>
              )}
              {item.rating && (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {item.rating.toFixed(1)} ({item.ratingCount ?? 0})
                </span>
              )}
              {item.prepTimeMinutes && (
                <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                  <Clock className="h-3.5 w-3.5" />
                  ~{item.prepTimeMinutes} min prep
                </span>
              )}
            </div>

            <p className="text-sm leading-relaxed text-gray-600">{item.description}</p>
          </div>

          {item.customizations && item.customizations.length > 0 && (
            <div className="space-y-4">
              {item.customizations.map((group) => {
                const chosen = effectiveSelected[group.id] ?? [];
                return (
                  <Card key={group.id}>
                    <CardContent className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-bold text-gray-900">{group.title}</h3>
                          <p className="text-xs text-gray-500">
                            {group.selectionType === 'single' ? 'Choose 1' : 'Optional · Select any'}
                          </p>
                        </div>
                        <Badge variant={group.required ? 'tomato' : 'neutral'}>
                          {group.required ? 'Required' : 'Optional'}
                        </Badge>
                      </div>

                      <div className="space-y-2">
                        {group.options.map((opt) => {
                          const isChecked = chosen.includes(opt.id);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => toggleOption(group, opt.id)}
                              className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition ${
                                isChecked
                                  ? 'border-tomato-500 bg-tomato-50/60 font-semibold text-gray-900'
                                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                              }`}
                            >
                              <span className="flex items-center gap-2.5">
                                <span
                                  className={`flex h-4 w-4 items-center justify-center border ${
                                    group.selectionType === 'single' ? 'rounded-full' : 'rounded'
                                  } ${
                                    isChecked
                                      ? 'border-tomato-500 bg-tomato-500'
                                      : 'border-gray-300 bg-white'
                                  }`}
                                >
                                  {isChecked && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                                </span>
                                {opt.label}
                              </span>
                              <span className="text-xs font-medium text-gray-500">
                                {opt.priceDelta > 0 ? `+${formatCurrency(opt.priceDelta)}` : 'Included'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center">
            <div className="flex items-center justify-between rounded-xl border border-gray-200 px-2 py-1 sm:w-36">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="rounded-lg p-2 text-gray-700 hover:bg-gray-100"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="text-base font-bold text-gray-900">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Increase quantity"
                className="rounded-lg p-2 text-gray-700 hover:bg-gray-100"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <Button
              size="lg"
              fullWidth
              disabled={!item.isAvailable || !restaurant.isOpen}
              onClick={handleAddToCart}
            >
              <ShoppingBag className="h-4 w-4" />
              {item.isAvailable && restaurant.isOpen
                ? `Add to Cart · ${formatCurrency(totalPrice)}`
                : 'Currently Unavailable'}
            </Button>
          </div>
        </div>
      </div>

      <CartConflictModal
        open={Boolean(conflictRestaurant)}
        currentRestaurantName={conflictRestaurant ?? ''}
        newRestaurantName={restaurant.name}
        onCancel={() => setConflictRestaurant(null)}
        onReplace={() => {
          replaceCartAndAdd(payload);
          setConflictRestaurant(null);
          toast.success(`Cart updated with ${quantity}× ${item.name}`);
          router.push('/cart');
        }}
      />
    </div>
  );
}
