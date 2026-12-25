'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, MapPin, Navigation, Phone, Store, Package } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Skeleton } from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { ORDER_STATUS_META } from '@/lib/constants';
import { formatCurrency } from '@/lib/formatters';
import { useOrdersStore, useRiderStore } from '@/stores';

export function RiderDeliveryDetailClient({ id }: { id: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const orders = useOrdersStore((state) => state.orders);
  const updateOrderStatus = useOrdersStore((state) => state.updateOrderStatus);
  const recordDeliveryComplete = useRiderStore((state) => state.recordDeliveryComplete);

  if (!hydrated) return <Skeleton className="h-80 w-full" />;

  const order = orders.find((o) => o.id === id);
  if (!order) {
    return (
      <EmptyState
        icon={<Package className="h-6 w-6" />}
        title="Delivery not found"
        description="This trip may have already completed or is not available."
        action={
          <Link href="/rider/deliveries">
            <Button size="sm">Back to Deliveries</Button>
          </Link>
        }
      />
    );
  }

  const meta = ORDER_STATUS_META[order.status];

  return (
    <div className="space-y-5">
      <Link
        href="/rider/deliveries"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-tomato-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to active deliveries
      </Link>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>{order.orderNumber}</CardTitle>
            <p className="mt-0.5 text-xs text-gray-500">
              Collect: {order.paymentMethod === 'cod' ? `${formatCurrency(order.total)} CASH` : 'Prepaid'}
            </p>
          </div>
          <Badge variant={meta.variant} dot>
            {meta.label}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl bg-gray-50 p-3.5">
            <Store className="mt-0.5 h-5 w-5 text-tomato-500" />
            <div>
              <p className="text-xs font-semibold uppercase text-gray-500">Pickup</p>
              <p className="text-sm font-bold text-gray-900">{order.restaurantName}</p>
              <p className="text-xs text-gray-600">{order.restaurantAddress}</p>
            </div>
          </div>

          <div className="flex items-start justify-between gap-3 rounded-xl bg-gray-50 p-3.5">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 text-emerald-600" />
              <div>
                <p className="text-xs font-semibold uppercase text-gray-500">Dropoff</p>
                <p className="text-sm font-bold text-gray-900">{order.customerName}</p>
                <p className="text-xs text-gray-600">
                  {order.address.street}, {order.address.city} — {order.address.pincode}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="icon"
              aria-label="Call customer"
              onClick={() => toast.info(`Calling ${order.customerName} (demo UI)`)}
            >
              <Phone className="h-4 w-4 text-tomato-600" />
            </Button>
          </div>

          {order.deliveryInstructions && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <strong>Delivery note:</strong> {order.deliveryInstructions}
            </div>
          )}

          <div className="border-t border-gray-100 pt-3">
            <p className="mb-2 text-xs font-bold uppercase text-gray-500">Order Items</p>
            <ul className="space-y-1 text-sm text-gray-700">
              {order.items.map((item, i) => (
                <li key={i}>
                  <strong>{item.quantity}×</strong> {item.name}
                </li>
              ))}
            </ul>
          </div>

          <Link href="/rider/navigation" className="block">
            <Button variant="outline" fullWidth>
              <Navigation className="h-4 w-4" />
              Open Route Map
            </Button>
          </Link>

          {/* Touch-friendly Progression Controls */}
          <div className="space-y-2 pt-1">
            {['pending', 'confirmed', 'preparing', 'ready_for_pickup'].includes(order.status) && (
              <Button
                fullWidth
                size="lg"
                onClick={() => {
                  updateOrderStatus(order.id, 'picked_up', 'Picked up by delivery partner.');
                  toast.success('Pickup confirmed!');
                }}
              >
                <CheckCircle2 className="h-5 w-5" />
                Confirm Order Pickup
              </Button>
            )}
            {order.status === 'picked_up' && (
              <Button
                fullWidth
                size="lg"
                onClick={() => {
                  updateOrderStatus(order.id, 'out_for_delivery', 'Heading toward customer address.');
                  toast.info('Marked Out for Delivery!');
                }}
              >
                <Navigation className="h-5 w-5" />
                Start Navigation to Customer
              </Button>
            )}
            {order.status === 'out_for_delivery' && (
              <Button
                fullWidth
                size="lg"
                variant="success"
                onClick={() => {
                  updateOrderStatus(order.id, 'delivered', 'Handed over to customer.');
                  recordDeliveryComplete(65);
                  toast.success('Delivery completed! +₹65 added to today’s earnings.');
                  router.push('/rider/dashboard');
                }}
              >
                <CheckCircle2 className="h-5 w-5" />
                Mark Order Delivered (+₹65)
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
