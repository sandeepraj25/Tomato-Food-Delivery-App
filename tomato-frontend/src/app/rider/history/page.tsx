'use client';

import { History, MapPin } from 'lucide-react';
import { Badge, Card, CardContent, EmptyState, Skeleton } from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { ORDER_STATUS_META } from '@/lib/constants';
import { formatCurrency, formatDateTime } from '@/lib/formatters';
import { useOrdersStore } from '@/stores';

export default function RiderHistoryPage() {
  const hydrated = useHydrated();
  const orders = useOrdersStore((state) => state.orders);

  if (!hydrated) return <Skeleton className="h-64 w-full" />;

  const completed = orders.filter((o) => o.status === 'delivered' || o.status === 'cancelled');

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-gray-900">Delivery History</h1>
        <p className="text-xs text-gray-500">Past trips and completed delivery payouts.</p>
      </div>

      {completed.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" />}
          title="No completed trips yet"
          description="Delivered orders will appear in your history log here."
        />
      ) : (
        <div className="space-y-3">
          {completed.map((order) => (
            <Card key={order.id}>
              <CardContent className="space-y-2.5">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-900">{order.orderNumber}</span>
                      <Badge variant={ORDER_STATUS_META[order.status].variant} dot>
                        {ORDER_STATUS_META[order.status].label}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-sm font-semibold text-gray-700">
                      {order.restaurantName}
                    </p>
                    <p className="text-xs text-gray-400">{formatDateTime(order.updatedAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-emerald-700">
                      {order.status === 'delivered' ? formatCurrency(65) : '₹0'}
                    </p>
                    <p className="text-[11px] text-gray-400">Trip fee</p>
                  </div>
                </div>
                <p className="flex items-center gap-1.5 text-xs text-gray-600">
                  <MapPin className="h-3.5 w-3.5 text-gray-400" />
                  {order.address.street}, {order.address.city}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
