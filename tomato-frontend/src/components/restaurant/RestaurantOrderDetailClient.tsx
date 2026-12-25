'use client';

import Link from 'next/link';
import { ArrowLeft, MapPin, Phone, ClipboardList } from 'lucide-react';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
  VegIndicator,
} from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { ORDER_STATUS_META } from '@/lib/constants';
import { formatCurrency, formatDateTime } from '@/lib/formatters';
import { useOrdersStore } from '@/stores';

export function RestaurantOrderDetailClient({ id }: { id: string }) {
  const hydrated = useHydrated();
  const orders = useOrdersStore((state) => state.orders);
  const updateOrderStatus = useOrdersStore((state) => state.updateOrderStatus);

  if (!hydrated) {
    return <Skeleton className="h-80 w-full" />;
  }

  const order = orders.find((o) => o.id === id);

  if (!order) {
    return (
      <EmptyState
        icon={<ClipboardList className="h-6 w-6" />}
        title="Order not found"
        description="This order ticket does not exist."
        action={
          <Link href="/restaurant/orders">
            <Button>Back to Orders</Button>
          </Link>
        }
      />
    );
  }

  const meta = ORDER_STATUS_META[order.status];

  return (
    <div className="space-y-6">
      <Link
        href="/restaurant/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-tomato-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to orders
      </Link>

      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-gray-900">{order.orderNumber}</h1>
              <Badge variant={meta.variant} dot>
                {meta.label}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-gray-500">Placed {formatDateTime(order.createdAt)}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {order.status === 'pending' && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-red-200 text-red-600"
                  onClick={() => {
                    updateOrderStatus(order.id, 'cancelled', 'Rejected by kitchen.');
                    toast.error('Order rejected.');
                  }}
                >
                  Reject
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    updateOrderStatus(order.id, 'confirmed', 'Accepted by kitchen.');
                    toast.success('Order accepted.');
                  }}
                >
                  Accept Order
                </Button>
              </>
            )}
            {order.status === 'confirmed' && (
              <Button
                size="sm"
                onClick={() => {
                  updateOrderStatus(order.id, 'preparing', 'Preparing now.');
                  toast.info('Status updated to Preparing.');
                }}
              >
                Start Preparing
              </Button>
            )}
            {order.status === 'preparing' && (
              <Button
                size="sm"
                variant="success"
                onClick={() => {
                  updateOrderStatus(order.id, 'ready_for_pickup', 'Ready for rider pickup.');
                  toast.success('Marked ready for pickup.');
                }}
              >
                Ready for Pickup
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Kitchen Order Ticket (KOT)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="divide-y divide-gray-100">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between py-3 text-sm">
                  <div className="flex items-center gap-2.5">
                    <VegIndicator isVeg={item.isVeg} />
                    <div>
                      <p className="font-bold text-gray-900">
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

            {order.deliveryInstructions && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <strong>Customer note:</strong> {order.deliveryInstructions}
              </div>
            )}

            <div className="space-y-1.5 border-t border-gray-200 pt-3 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Item Subtotal</span>
                <span>{formatCurrency(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Taxes (5%)</span>
                <span>{formatCurrency(order.taxes)}</span>
              </div>
              <div className="flex justify-between border-t border-gray-100 pt-2 text-base font-extrabold text-gray-900">
                <span>Total Order Value</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Customer Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="font-bold text-gray-900">{order.customerName}</p>
              <p className="mt-1 flex items-center gap-1.5 text-gray-600">
                <Phone className="h-3.5 w-3.5 text-gray-400" />
                {order.customerPhone}
              </p>
            </div>
            <div className="flex items-start gap-2 border-t border-gray-100 pt-3 text-gray-600">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-tomato-500" />
              <p className="text-xs leading-relaxed">
                {order.address.street}, {order.address.city} ({order.address.pincode})
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
