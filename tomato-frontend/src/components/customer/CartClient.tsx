'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Minus, Plus, ShoppingBag, Tag, Trash2, ArrowRight, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  Input,
  Skeleton,
  VegIndicator,
} from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { MOCK_COUPONS } from '@/lib/constants';
import { formatCurrency } from '@/lib/formatters';
import { calculateCartSummary, useCartStore } from '@/stores';

export function CartClient() {
  const hydrated = useHydrated();
  const [couponInput, setCouponInput] = useState('');
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const {
    items,
    restaurantName,
    restaurantSlug,
    couponCode,
    updateQuantity,
    removeItem,
    applyCoupon,
    removeCoupon,
    clearCart,
  } = useCartStore();

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-10">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
          title="Your cart is empty"
          description="Looks like you haven't added any delicious food yet. Explore top restaurants near you."
          action={
            <Link href="/restaurants">
              <Button size="md">Browse Restaurants</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const summary = calculateCartSummary(items, couponCode);

  const handleApplyCoupon = (code?: string) => {
    const target = code ?? couponInput;
    const res = applyCoupon(target);
    if (res.ok) {
      toast.success(res.message);
      setCouponInput('');
    } else {
      toast.error(res.message);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 sm:text-3xl">Your Cart</h1>
          {restaurantName && (
            <p className="mt-1 text-sm text-gray-500">
              Ordering from{' '}
              <Link
                href={`/restaurants/${restaurantSlug ?? ''}`}
                className="font-semibold text-tomato-600 hover:underline"
              >
                {restaurantName}
              </Link>
            </p>
          )}
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="text-red-600 hover:bg-red-50 hover:text-red-700"
          onClick={() => setClearConfirmOpen(true)}
        >
          <Trash2 className="h-4 w-4" />
          Clear Cart
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Items List */}
        <div className="space-y-4 lg:col-span-2">
          {items.map((item) => (
            <Card key={item.cartKey}>
              <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                  <Image src={item.image} alt={item.name} fill sizes="96px" className="object-cover" />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <VegIndicator isVeg={item.isVeg} />
                    <Link
                      href={`/food/${item.menuItemId}`}
                      className="truncate text-base font-bold text-gray-900 hover:text-tomato-600"
                    >
                      {item.name}
                    </Link>
                  </div>
                  {item.customizations.length > 0 && (
                    <p className="text-xs text-gray-500">
                      {item.customizations.map((c) => c.optionLabels.join(', ')).join(' · ')}
                    </p>
                  )}
                  <p className="text-sm font-semibold text-gray-700">
                    {formatCurrency(item.unitPrice)} each
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <div className="flex items-center gap-1 rounded-xl border border-gray-200 bg-gray-50 p-1">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.cartKey, -1)}
                      aria-label={`Decrease quantity of ${item.name}`}
                      className="rounded-lg p-1.5 text-gray-700 hover:bg-white"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-7 text-center text-sm font-bold text-gray-900">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.cartKey, 1)}
                      aria-label={`Increase quantity of ${item.name}`}
                      className="rounded-lg p-1.5 text-gray-700 hover:bg-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-extrabold text-gray-900">
                      {formatCurrency(item.unitPrice * item.quantity)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        removeItem(item.cartKey);
                        toast.info(`Removed ${item.name}`);
                      }}
                      aria-label={`Remove ${item.name}`}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Summary & Coupons */}
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-tomato-500" />
                Apply Coupon
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {couponCode ? (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-bold text-emerald-800">{couponCode} applied</p>
                    <p className="text-[11px] text-emerald-700">
                      Saved {formatCurrency(summary.discount)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      removeCoupon();
                      toast.info('Coupon removed.');
                    }}
                    className="rounded-md p-1 text-emerald-700 hover:bg-emerald-100"
                    aria-label="Remove coupon"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex gap-2">
                    <Input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Enter code"
                    />
                    <Button variant="outline" onClick={() => handleApplyCoupon()}>
                      Apply
                    </Button>
                  </div>
                  <div className="space-y-2 pt-1">
                    {MOCK_COUPONS.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => handleApplyCoupon(c.code)}
                        className="flex w-full items-center justify-between rounded-xl border border-dashed border-gray-200 px-3 py-2 text-left transition hover:border-tomato-300 hover:bg-tomato-50/40"
                      >
                        <div>
                          <p className="text-xs font-bold text-tomato-600">{c.code}</p>
                          <p className="text-[11px] text-gray-500">{c.description}</p>
                        </div>
                        <span className="text-xs font-semibold text-gray-700">Apply</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Bill Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Item Subtotal ({summary.itemCount} items)</span>
                <span className="font-medium text-gray-900">{formatCurrency(summary.subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery Fee</span>
                <span className={summary.deliveryFee === 0 ? 'font-semibold text-emerald-700' : 'text-gray-900'}>
                  {summary.deliveryFee === 0 ? 'FREE' : formatCurrency(summary.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Platform Fee</span>
                <span className="text-gray-900">{formatCurrency(summary.platformFee)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Taxes (5% GST)</span>
                <span className="text-gray-900">{formatCurrency(summary.taxes)}</span>
              </div>
              {summary.discount > 0 && (
                <div className="flex justify-between font-semibold text-emerald-700">
                  <span>Coupon Discount ({couponCode})</span>
                  <span>−{formatCurrency(summary.discount)}</span>
                </div>
              )}

              <div className="flex justify-between border-t border-gray-200 pt-3 text-base font-extrabold text-gray-900">
                <span>To Pay</span>
                <span>{formatCurrency(summary.total)}</span>
              </div>

              <Link href="/checkout" className="block pt-2">
                <Button fullWidth size="lg">
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={() => {
          clearCart();
          setClearConfirmOpen(false);
          toast.info('Cart cleared.');
        }}
        title="Clear your cart?"
        description="All items currently in your cart will be removed."
        confirmLabel="Clear Cart"
      />
    </div>
  );
}
