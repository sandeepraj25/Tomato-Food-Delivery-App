'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Phone,
  RotateCcw,
  XCircle,
  Package,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  Skeleton,
  VegIndicator,
} from '@/components/ui';
import { MENU_ITEMS } from '@/data/mockData';
import { useHydrated } from '@/hooks/useHydrated';
import { ORDER_FLOW_STEPS, ORDER_STATUS_META } from '@/lib/constants';
import { formatCurrency, formatDateTime, formatTime } from '@/lib/formatters';
import { useCartStore, useOrdersStore } from '@/stores';

export function OrderDetailClient({ id }: { id: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  const orders = useOrdersStore((state) => state.orders);
  const cancelOrder = useOrdersStore((state) => state.cancelOrder);
  const replaceCartAndAdd = useCartStore((state) => state.replaceCartAndAdd);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-4xl space-y-5 px-4 py-8">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const order = orders.find((o) => o.id === id);

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title="Order not found"
          description="We could not find this order in your history."
          action={
            <Link href="/orders">
              <Button>Back to Orders</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const meta = ORDER_STATUS_META[order.status];
  const canCancel = order.status === 'pending' || order.status === 'confirmed';
  const isTrackable = !['delivered', 'cancelled'].includes(order.status);
  const currentStepIndex = ORDER_FLOW_STEPS.indexOf(order.status);

  const handleReorder = () => {
    const first = order.items[0];
    if (!first) return;
    const menuItem = MENU_ITEMS.find((m) => m.id === first.menuItemId);
    replaceCartAndAdd({
      menuItemId: first.menuItemId,
      restaurantId: order.restaurantId,
      restaurantName: order.restaurantName,
      restaurantSlug: order.restaurantSlug,
      name: first.name,
      image: menuItem?.image ?? order.restaurantImage,
      isVeg: first.isVeg,
      basePrice: first.unitPrice,
      quantity: first.quantity,
    });
    toast.success('Items added to cart.');
    router.push('/cart');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-tomato-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to orders
      </Link>

      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-extrabold text-gray-900 sm:text-2xl">
                {order.orderNumber}
              </h1>
              <Badge variant={meta.variant} dot>
                {meta.label}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-gray-500">
              {order.restaurantName} · Placed {formatDateTime(order.createdAt)}
            </p>
            <p className="mt-1 text-xs text-gray-500">{meta.description}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isTrackable && (
              <Link href={`/orders/${order.id}/track`}>
                <Button size="sm">
                  <MapPin className="h-4 w-4" />
                  Live Tracking
                </Button>
              </Link>
            )}
            <Button size="sm" variant="outline" onClick={handleReorder}>
              <RotateCcw className="h-4 w-4" />
              Reorder
            </Button>
            {canCancel && (
              <Button
                size="sm"
                variant="outline"
                className="border-red-200 text-red-600 hover:bg-red-50"
                onClick={() => setCancelModalOpen(true)}
              >
                <XCircle className="h-4 w-4" />
                Cancel
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Order Progress</CardTitle>
          </CardHeader>
          <CardContent>
            {order.status === 'cancelled' ? (
              <div className="space-y-4">
                {order.timeline.map((event, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <XCircle
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        event.status === 'cancelled' ? 'text-red-500' : 'text-gray-400'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{event.label}</p>
                      <p className="text-xs text-gray-500">{formatDateTime(event.timestamp)}</p>
                      {event.note && <p className="mt-1 text-xs text-gray-600">{event.note}</p>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-5">
                {ORDER_FLOW_STEPS.map((step, idx) => {
                  const event = order.timeline.find((t) => t.status === step);
                  const completed = idx <= currentStepIndex;
                  const isCurrent = idx === currentStepIndex;
                  return (
                    <div key={step} className="relative flex items-start gap-3.5">
                      {idx < ORDER_FLOW_STEPS.length - 1 && (
                        <span
                          className={`absolute left-[9px] top-6 h-full w-0.5 ${
                            idx < currentStepIndex ? 'bg-emerald-500' : 'bg-gray-200'
                          }`}
                        />
                      )}
                      <CheckCircle2
                        className={`relative z-10 h-5 w-5 shrink-0 rounded-full bg-white ${
                          completed
                            ? isCurrent
                              ? 'text-tomato-500'
                              : 'text-emerald-500'
                            : 'text-gray-300'
                        }`}
                      />
                      <div className="flex-1 pb-1">
                        <div className="flex items-center justify-between gap-2">
                          <p
                            className={`text-sm font-semibold ${
                              completed ? 'text-gray-900' : 'text-gray-400'
                            }`}
                          >
                            {ORDER_STATUS_META[step].label}
                          </p>
                          {event && (
                            <span className="text-xs text-gray-400">
                              {formatTime(event.timestamp)}
                            </span>
                          )}
                        </div>
                        {completed && (
                          <p className="text-xs text-gray-500">
                            {ORDER_STATUS_META[step].description}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Delivery Address</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p className="font-bold text-gray-900">{order.address.label}</p>
              <p className="text-gray-600">{order.address.street}</p>
              <p className="text-xs text-gray-500">
                {order.address.city}, {order.address.state} — {order.address.pincode}
              </p>
              {order.deliveryInstructions && (
                <p className="mt-2 rounded-lg bg-gray-50 p-2 text-xs text-gray-600">
                  “{order.deliveryInstructions}”
                </p>
              )}
            </CardContent>
          </Card>

          {order.riderName && (
            <Card>
              <CardHeader>
                <CardTitle>Delivery Partner</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-900">{order.riderName}</p>
                  <p className="text-xs text-gray-500">{order.riderPhone}</p>
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Contact rider"
                  onClick={() => toast.info(`Calling ${order.riderName} (demo UI)`)}
                >
                  <Phone className="h-4 w-4 text-tomato-500" />
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Order Receipt</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="divide-y divide-gray-100">
            {order.items.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between py-2.5 text-sm">
                <div className="flex items-center gap-2.5">
                  <VegIndicator isVeg={item.isVeg} />
                  <div>
                    <p className="font-semibold text-gray-900">
                      {item.quantity}× {item.name}
                    </p>
                    {item.customizationsSummary && (
                      <p className="text-xs text-gray-500">{item.customizationsSummary}</p>
                    )}
                  </div>
                </div>
                <span className="font-semibold text-gray-900">{formatCurrency(item.totalPrice)}</span>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-gray-200 pt-3 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Delivery Fee</span>
              <span>{order.deliveryFee === 0 ? 'FREE' : formatCurrency(order.deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Platform Fee</span>
              <span>{formatCurrency(order.platformFee)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Taxes (5% GST)</span>
              <span>{formatCurrency(order.taxes)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between font-semibold text-emerald-700">
                <span>Discount</span>
                <span>−{formatCurrency(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-extrabold text-gray-900">
              <span>Total Paid ({order.paymentMethod.toUpperCase()})</span>
              <span>{formatCurrency(order.total)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        onConfirm={() => {
          const res = cancelOrder(order.id, 'Cancelled by customer.');
          if (res.ok) toast.success(res.message);
          else toast.error(res.message);
          setCancelModalOpen(false);
        }}
        title="Cancel this order?"
        description="Orders can only be cancelled before preparation starts. A mock refund will be recorded for prepaid orders."
        confirmLabel="Yes, Cancel Order"
      />
    </div>
  );
}
