'use client';

import Link from 'next/link';
import {
  IndianRupee,
  PackageCheck,
  BellRing,
  Navigation,
  MapPin,
  ArrowRight,
  Star,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Skeleton, Switch } from '@/components/ui';
import { StatCard } from '@/components/restaurant/StatCard';
import { useHydrated } from '@/hooks/useHydrated';
import { ORDER_STATUS_META } from '@/lib/constants';
import { formatCurrency } from '@/lib/formatters';
import { useOrdersStore, useRiderStore } from '@/stores';

export default function RiderDashboardPage() {
  const hydrated = useHydrated();
  const riders = useRiderStore((state) => state.riders);
  const activeRiderId = useRiderStore((state) => state.activeRiderId);
  const offers = useRiderStore((state) => state.offers);
  const toggleOnline = useRiderStore((state) => state.toggleOnline);
  const orders = useOrdersStore((state) => state.orders);

  if (!hydrated) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  const rider = riders.find((r) => r.id === activeRiderId) ?? riders[0];
  const isOnline = rider.status !== 'offline';
  const pendingOffers = offers.filter((o) => o.status === 'pending');
  const activeOrder = orders.find(
    (o) =>
      (o.riderId === rider.id || o.id === rider.currentOrderId) &&
      !['delivered', 'cancelled'].includes(o.status)
  );

  return (
    <div className="space-y-5">
      {/* Online Status Hero */}
      <Card className={isOnline ? 'border-emerald-200 bg-emerald-50/70' : 'border-gray-200 bg-gray-100/70'}>
        <CardContent className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Duty Status</p>
            <h1 className="mt-0.5 text-xl font-extrabold text-gray-900">
              {rider.status === 'busy'
                ? 'On Active Delivery'
                : isOnline
                ? 'You are Online'
                : 'You are Offline'}
            </h1>
            <p className="mt-0.5 text-xs text-gray-600">{rider.zone}</p>
          </div>

          <Switch
            checked={isOnline}
            label="Toggle duty status"
            onChange={() => {
              toggleOnline();
              toast.info(isOnline ? 'Duty paused.' : 'Ready to accept delivery offers!');
            }}
          />
        </CardContent>
      </Card>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4">
        <StatCard
          label="Today's Earnings"
          value={formatCurrency(rider.todayEarnings)}
          hint={`${rider.todayDeliveries} trips`}
          icon={<IndianRupee className="h-5 w-5" />}
          accentClass="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Total Deliveries"
          value={String(rider.totalDeliveries)}
          hint={`${rider.rating.toFixed(1)}★ rating`}
          icon={<PackageCheck className="h-5 w-5" />}
          accentClass="bg-blue-50 text-blue-600"
        />
      </div>

      {/* Active Delivery Card */}
      {activeOrder ? (
        <Card className="border-tomato-200">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="flex items-center gap-2">
              <Navigation className="h-4 w-4 text-tomato-500" />
              Current Delivery
            </CardTitle>
            <Badge variant={ORDER_STATUS_META[activeOrder.status].variant} dot>
              {ORDER_STATUS_META[activeOrder.status].label}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-base font-extrabold text-gray-900">{activeOrder.restaurantName}</p>
              <p className="text-xs text-gray-500">{activeOrder.restaurantAddress}</p>
            </div>
            <div className="flex items-start gap-2 rounded-xl bg-gray-50 p-3 text-xs text-gray-700">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-tomato-500" />
              <div>
                <p className="font-bold text-gray-900">Drop: {activeOrder.customerName}</p>
                <p>{activeOrder.address.street}, {activeOrder.address.city}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Link href="/rider/navigation">
                <Button variant="outline" fullWidth size="sm">
                  <Navigation className="h-4 w-4" />
                  Navigate
                </Button>
              </Link>
              <Link href={`/rider/deliveries/${activeOrder.id}`}>
                <Button fullWidth size="sm">
                  Update Status
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Pending Offers Banner */}
      <Card>
        <CardContent className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-tomato-50 text-tomato-600">
              <BellRing className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">
                {pendingOffers.length} Incoming Delivery {pendingOffers.length === 1 ? 'Offer' : 'Offers'}
              </p>
              <p className="text-xs text-gray-500">Review distances and estimated payouts</p>
            </div>
          </div>

          <Link href="/rider/offers">
            <Button size="sm">View Offers</Button>
          </Link>
        </CardContent>
      </Card>

      {/* Quick Links */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/rider/history">
          <Card className="transition hover:border-gray-300">
            <CardContent className="flex items-center justify-between p-4">
              <span className="text-sm font-bold text-gray-800">Trip History</span>
              <ArrowRight className="h-4 w-4 text-gray-400" />
            </CardContent>
          </Card>
        </Link>
        <Link href="/rider/earnings">
          <Card className="transition hover:border-gray-300">
            <CardContent className="flex items-center justify-between p-4">
              <span className="flex items-center gap-1.5 text-sm font-bold text-gray-800">
                <Star className="h-4 w-4 text-amber-400" />
                Weekly Pay
              </span>
              <ArrowRight className="h-4 w-4 text-gray-400" />
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
