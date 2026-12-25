'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Package, MapPin, RotateCcw, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Card, CardContent, EmptyState, Skeleton, Tabs } from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { ORDER_STATUS_META } from '@/lib/constants';
import { formatCurrency, formatDateTime } from '@/lib/formatters';
import { MENU_ITEMS } from '@/data/mockData';
import { useCartStore, useOrdersStore } from '@/stores';
import type { Order } from '@/types';

const ACTIVE_STATUSES = ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'picked_up', 'out_for_delivery'];

export default function OrdersPage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [tab, setTab] = useState<'active' | 'past'>('active');
  const orders = useOrdersStore((state) => state.orders);
  const replaceCartAndAdd = useCartStore((state) => state.replaceCartAndAdd);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-36 w-full" />
      </div>
    );
  }

  const activeOrders = orders.filter((o) => ACTIVE_STATUSES.includes(o.status));
  const pastOrders = orders.filter((o) => !ACTIVE_STATUSES.includes(o.status));
  const visible = tab === 'active' ? activeOrders : pastOrders;

  const handleReorder = (order: Order) => {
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
    toast.success(`Reordered items from ${order.restaurantName}`);
    router.push('/cart');
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 sm:text-3xl">Your Orders</h1>
          <p className="text-sm text-gray-500">Track active deliveries or reorder past favorites.</p>
        </div>

        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'active', label: 'Current Orders', count: activeOrders.length },
            { value: 'past', label: 'Past Orders', count: pastOrders.length },
          ]}
        />
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title={tab === 'active' ? 'No active orders' : 'No past orders yet'}
          description={
            tab === 'active'
              ? 'Ready to eat? Place an order and track it live right here.'
              : 'Your delivered and cancelled orders will appear here.'
          }
          action={
            <Link href="/restaurants">
              <Button>Order Now</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {visible.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            const isTrackable = ACTIVE_STATUSES.includes(order.status);

            return (
              <Card key={order.id} className="transition hover:border-gray-300">
                <CardContent className="space-y-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-4">
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                        <Image
                          src={order.restaurantImage}
                          alt={order.restaurantName}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/orders/${order.id}`}
                            className="text-base font-bold text-gray-900 hover:text-tomato-600"
                          >
                            {order.restaurantName}
                          </Link>
                          <Badge variant={meta.variant} dot>
                            {meta.label}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {order.orderNumber} · {formatDateTime(order.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-lg font-extrabold text-gray-900">
                        {formatCurrency(order.total)}
                      </p>
                      <p className="text-xs uppercase text-gray-400">{order.paymentMethod}</p>
                    </div>
                  </div>

                  <p className="text-sm text-gray-600">
                    {order.items.map((item) => `${item.quantity}× ${item.name}`).join(', ')}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
                    <Link
                      href={`/orders/${order.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-gray-700 hover:text-tomato-600"
                    >
                      View Details
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>

                    <div className="flex items-center gap-2">
                      {isTrackable && (
                        <Link href={`/orders/${order.id}/track`}>
                          <Button size="sm" variant="primary">
                            <MapPin className="h-3.5 w-3.5" />
                            Track Order
                          </Button>
                        </Link>
                      )}
                      <Button size="sm" variant="outline" onClick={() => handleReorder(order)}>
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reorder
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
