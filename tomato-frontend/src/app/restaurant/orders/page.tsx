'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ClipboardList, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Card, CardContent, EmptyState, Skeleton, Tabs } from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { ORDER_STATUS_META } from '@/lib/constants';
import { formatCurrency, formatDateTime } from '@/lib/formatters';
import { useOrdersStore, useRestaurantStore } from '@/stores';
import type { OrderStatus } from '@/types';

type OrderFilter = 'all' | 'incoming' | 'preparing' | 'ready' | 'completed';

export default function RestaurantOrdersPage() {
  const hydrated = useHydrated();
  const [filter, setFilter] = useState<OrderFilter>('all');

  const restaurant = useRestaurantStore((state) => state.restaurant);
  const allOrders = useOrdersStore((state) => state.orders);
  const updateOrderStatus = useOrdersStore((state) => state.updateOrderStatus);

  if (!hydrated) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  const orders = allOrders.filter((o) => o.restaurantId === restaurant.id);

  const filtered = orders.filter((o) => {
    switch (filter) {
      case 'incoming':
        return o.status === 'pending' || o.status === 'confirmed';
      case 'preparing':
        return o.status === 'preparing';
      case 'ready':
        return o.status === 'ready_for_pickup' || o.status === 'picked_up' || o.status === 'out_for_delivery';
      case 'completed':
        return o.status === 'delivered' || o.status === 'cancelled';
      default:
        return true;
    }
  });

  const advanceStatus = (orderId: string, orderNumber: string, nextStatus: OrderStatus, note: string) => {
    updateOrderStatus(orderId, nextStatus, note);
    toast.success(`${orderNumber} → ${ORDER_STATUS_META[nextStatus].label}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">Order Management</h1>
        <p className="text-sm text-gray-500">
          Accept, reject, and advance orders through your kitchen workflow.
        </p>
      </div>

      <Tabs<OrderFilter>
        value={filter}
        onChange={setFilter}
        items={[
          { value: 'all', label: 'All', count: orders.length },
          {
            value: 'incoming',
            label: 'Incoming',
            count: orders.filter((o) => o.status === 'pending' || o.status === 'confirmed').length,
          },
          {
            value: 'preparing',
            label: 'Preparing',
            count: orders.filter((o) => o.status === 'preparing').length,
          },
          {
            value: 'ready',
            label: 'Ready / Out',
            count: orders.filter((o) =>
              ['ready_for_pickup', 'picked_up', 'out_for_delivery'].includes(o.status)
            ).length,
          },
          {
            value: 'completed',
            label: 'Completed',
            count: orders.filter((o) => o.status === 'delivered' || o.status === 'cancelled').length,
          },
        ]}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="No orders in this queue"
          description="New customer orders matching this status will appear here automatically."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            return (
              <Card key={order.id}>
                <CardContent className="space-y-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/restaurant/orders/${order.id}`}
                          className="text-base font-extrabold text-gray-900 hover:text-tomato-600"
                        >
                          {order.orderNumber}
                        </Link>
                        <Badge variant={meta.variant} dot>
                          {meta.label}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-500">
                        {order.customerName} · {order.customerPhone} · {formatDateTime(order.createdAt)}
                      </p>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-lg font-extrabold text-gray-900">
                        {formatCurrency(order.total)}
                      </p>
                      <p className="text-xs uppercase text-gray-400">
                        {order.paymentMethod} · {order.paymentStatus}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-gray-50 p-3 text-sm text-gray-700">
                    {order.items.map((item, i) => (
                      <div key={i} className="flex justify-between py-0.5">
                        <span>
                          <strong>{item.quantity}×</strong> {item.name}
                          {item.customizationsSummary ? ` (${item.customizationsSummary})` : ''}
                        </span>
                        <span className="font-medium">{formatCurrency(item.totalPrice)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <Link
                      href={`/restaurant/orders/${order.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-gray-700 hover:text-tomato-600"
                    >
                      View full ticket
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>

                    <div className="flex flex-wrap items-center gap-2">
                      {order.status === 'pending' && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-red-200 text-red-600 hover:bg-red-50"
                            onClick={() =>
                              advanceStatus(
                                order.id,
                                order.orderNumber,
                                'cancelled',
                                'Rejected by restaurant partner (demo).'
                              )
                            }
                          >
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            onClick={() =>
                              advanceStatus(
                                order.id,
                                order.orderNumber,
                                'confirmed',
                                'Accepted by kitchen.'
                              )
                            }
                          >
                            Accept Order
                          </Button>
                        </>
                      )}
                      {order.status === 'confirmed' && (
                        <Button
                          size="sm"
                          onClick={() =>
                            advanceStatus(
                              order.id,
                              order.orderNumber,
                              'preparing',
                              'Order moved to kitchen preparation.'
                            )
                          }
                        >
                          Start Preparing
                        </Button>
                      )}
                      {order.status === 'preparing' && (
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() =>
                            advanceStatus(
                              order.id,
                              order.orderNumber,
                              'ready_for_pickup',
                              'Packed and waiting at pickup counter.'
                            )
                          }
                        >
                          Ready for Pickup
                        </Button>
                      )}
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
