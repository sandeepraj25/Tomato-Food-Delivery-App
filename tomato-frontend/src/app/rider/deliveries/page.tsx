'use client';

import Link from 'next/link';
import { Package, MapPin, ArrowRight } from 'lucide-react';
import { Badge, Button, Card, CardContent, EmptyState, Skeleton } from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { ORDER_STATUS_META } from '@/lib/constants';
import { formatCurrency } from '@/lib/formatters';
import { useOrdersStore, useRiderStore } from '@/stores';

export default function RiderDeliveriesPage() {
  const hydrated = useHydrated();
  const orders = useOrdersStore((state) => state.orders);
  const activeRiderId = useRiderStore((state) => state.activeRiderId);

  if (!hydrated) return <Skeleton className="h-64 w-full" />;

  const activeDeliveries = orders.filter(
    (o) => !['delivered', 'cancelled'].includes(o.status) && (o.riderId === activeRiderId || o.status === 'ready_for_pickup' || o.status === 'out_for_delivery')
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-gray-900">Active Deliveries</h1>
        <p className="text-xs text-gray-500">Tap any delivery to confirm pickup or completion.</p>
      </div>

      {activeDeliveries.length === 0 ? (
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title="No active deliveries"
          description="Accept an offer to start your next delivery trip."
          action={
            <Link href="/rider/offers">
              <Button size="sm">Check Offers</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {activeDeliveries.map((order) => (
            <Card key={order.id}>
              <CardContent className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-gray-900">{order.orderNumber}</span>
                      <Badge variant={ORDER_STATUS_META[order.status].variant} dot>
                        {ORDER_STATUS_META[order.status].label}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm font-bold text-gray-800">{order.restaurantName}</p>
                    <p className="text-xs text-gray-500">{order.restaurantAddress}</p>
                  </div>
                  <span className="text-sm font-extrabold text-gray-900">
                    {formatCurrency(order.total)}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-gray-600">
                  <MapPin className="h-3.5 w-3.5 text-tomato-500" />
                  <span className="truncate">
                    {order.customerName} · {order.address.street}
                  </span>
                </div>

                <Link href={`/rider/deliveries/${order.id}`} className="block">
                  <Button fullWidth size="sm">
                    Open Delivery
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
