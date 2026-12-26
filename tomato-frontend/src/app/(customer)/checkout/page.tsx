'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MapPin,
  ShoppingBag,
  Smartphone,
  Wallet,
  Building2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Skeleton,
  VegIndicator,
} from '@/components/ui';
import { RESTAURANTS } from '@/data/mockData';
import { useHydrated } from '@/hooks/useHydrated';
import { env } from '@/lib/env';
import { formatCurrency } from '@/lib/formatters';
import { getStoredJwtToken } from '@/services/api/adapters';
import { createOrderApi } from '@/services/api/orders.api';
import {
  calculateCartSummary,
  useAuthStore,
  useCartStore,
  useCustomerStore,
  useOrdersStore,
} from '@/stores';
import type { PaymentMethod } from '@/types';

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  label: string;
  description: string;
  icon: typeof Smartphone;
}> = [
  { id: 'upi', label: 'UPI', description: 'GPay, PhonePe, Paytm & any UPI app', icon: Smartphone },
  { id: 'card', label: 'Credit / Debit Card', description: 'Visa, Mastercard, RuPay', icon: CreditCard },
  { id: 'netbanking', label: 'Netbanking', description: 'All major Indian banks', icon: Building2 },
  { id: 'cod', label: 'Cash on Delivery', description: 'Pay cash or UPI on arrival', icon: Wallet },
];

export default function CheckoutPage() {
  const router = useRouter();
  const hydrated = useHydrated();

  const { items, restaurantId, restaurantName, restaurantSlug, couponCode, clearCart } =
    useCartStore();
  const profile = useCustomerStore((state) => state.profile);
  const session = useAuthStore((state) => state.session);
  const placeOrder = useOrdersStore((state) => state.placeOrder);

  const defaultAddr =
    profile.addresses.find((a) => a.isDefault) ?? profile.addresses[0] ?? null;

  const [selectedAddressId, setSelectedAddressId] = useState<string>(defaultAddr?.id ?? '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [instructions, setInstructions] = useState('');
  const [isPlacing, setIsPlacing] = useState(false);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-10">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
          title="Your cart is empty"
          description="Add items from a restaurant before proceeding to checkout."
          action={
            <Link href="/restaurants">
              <Button size="md">Browse Restaurants</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const activeAddress =
    profile.addresses.find((a) => a.id === selectedAddressId) ?? defaultAddr;
  const summary = calculateCartSummary(items, couponCode);
  const restaurant = RESTAURANTS.find((r) => r.id === restaurantId);

  const handlePlaceOrder = async () => {
    if (!activeAddress) {
      toast.error('Please add or select a delivery address.');
      return;
    }

    setIsPlacing(true);
    try {
      let backendOrderId: string | null = null;
      const token = getStoredJwtToken();

      if (!env.useMockApi && token && restaurantId) {
        try {
          const apiOrder = await createOrderApi(
            {
              restaurantId,
              items: items.map((item) => ({
                menuItemId: item.menuItemId,
                name: item.name,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
              })),
              deliveryAddress: `${activeAddress.street}, ${activeAddress.city} ${activeAddress.pincode}`,
              deliveryLat: activeAddress.coordinates.lat,
              deliveryLng: activeAddress.coordinates.lng,
              paymentMethod: paymentMethod === 'cod' ? 'COD' : 'ONLINE',
              total: summary.total,
            },
            `checkout-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
          );
          backendOrderId = apiOrder.id;
        } catch {
          // Fall back to local store order when using demo restaurant/menu IDs
        }
      }

      const localOrder = placeOrder({
        customerId: session?.userId ?? profile.id,
        customerName: session?.name ?? profile.name,
        customerPhone: session?.phone ?? profile.phone,
        restaurantId: restaurantId ?? items[0].restaurantId,
        restaurantName: restaurantName ?? items[0].restaurantName,
        restaurantSlug: restaurantSlug ?? items[0].restaurantSlug,
        restaurantImage: restaurant?.image ?? items[0].image,
        restaurantAddress: restaurant?.address ?? 'New Delhi',
        items: items.map((item) => ({
          menuItemId: item.menuItemId,
          name: item.name,
          isVeg: item.isVeg,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.unitPrice * item.quantity,
          customizationsSummary:
            item.customizations.length > 0
              ? item.customizations.map((c) => c.optionLabels.join(', ')).join(' · ')
              : undefined,
        })),
        address: activeAddress,
        deliveryInstructions: instructions.trim() || undefined,
        couponCode: couponCode ?? undefined,
        subtotal: summary.subtotal,
        deliveryFee: summary.deliveryFee,
        platformFee: summary.platformFee,
        taxes: summary.taxes,
        discount: summary.discount,
        total: summary.total,
        status: 'pending',
        paymentMethod,
        paymentStatus: paymentMethod === 'cod' ? 'pending' : 'paid',
        estimatedMinutes: restaurant?.prepTimeMinutes ? restaurant.prepTimeMinutes + 15 : 35,
      });

      clearCart();
      toast.success('Order placed successfully!');
      router.push(`/orders/${backendOrderId ?? localOrder.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to place order.');
    } finally {
      setIsPlacing(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <Link
            href="/cart"
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-tomato-600"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Cart
          </Link>
          <h1 className="text-2xl font-extrabold text-gray-900 sm:text-3xl">Checkout</h1>
          {restaurantName && (
            <p className="mt-1 text-sm text-gray-500">
              Ordering from <span className="font-semibold text-gray-800">{restaurantName}</span>
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Delivery Address */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-tomato-500" />
                Delivery Address
              </CardTitle>
              <Link
                href="/profile/addresses"
                className="text-xs font-semibold text-tomato-600 hover:underline"
              >
                Manage Addresses
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {profile.addresses.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-600">
                  No saved addresses found.{' '}
                  <Link href="/profile/addresses" className="font-semibold text-tomato-600 underline">
                    Add an address
                  </Link>{' '}
                  to continue.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {profile.addresses.map((addr) => {
                    const selected = activeAddress?.id === addr.id;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => setSelectedAddressId(addr.id)}
                        className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                          selected
                            ? 'border-tomato-500 bg-tomato-50/60 ring-1 ring-tomato-500'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-sm font-bold text-gray-900">{addr.label}</span>
                          {selected && <CheckCircle2 className="h-4 w-4 text-tomato-600" />}
                        </div>
                        <p className="mt-1 text-xs font-medium text-gray-700">
                          {addr.recipientName} · {addr.phone}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {addr.street}, {addr.city} - {addr.pincode}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payment Method */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-tomato-500" />
                Payment Method
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {PAYMENT_OPTIONS.map((option) => {
                const Icon = option.icon;
                const selected = paymentMethod === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setPaymentMethod(option.id)}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                      selected
                        ? 'border-tomato-500 bg-tomato-50/60 ring-1 ring-tomato-500'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-tomato-600" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-gray-900">{option.label}</p>
                      <p className="text-xs text-gray-500">{option.description}</p>
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {/* Delivery Instructions */}
          <Card>
            <CardHeader>
              <CardTitle>Delivery Instructions (Optional)</CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                placeholder="e.g., Leave at door, ring bell once, call on arrival"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
              />
            </CardContent>
          </Card>
        </div>

        {/* Order & Bill Summary */}
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="max-h-52 space-y-2.5 overflow-y-auto border-b border-gray-100 pb-3">
                {items.map((item) => (
                  <div key={item.cartKey} className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <VegIndicator isVeg={item.isVeg} />
                      <span className="text-gray-800">
                        {item.quantity} × {item.name}
                      </span>
                    </div>
                    <span className="shrink-0 font-medium text-gray-900">
                      {formatCurrency(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex justify-between text-gray-600">
                <span>Item Subtotal</span>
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

              <Button
                fullWidth
                size="lg"
                isLoading={isPlacing}
                disabled={!activeAddress}
                onClick={handlePlaceOrder}
              >
                Place Order · {formatCurrency(summary.total)}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
