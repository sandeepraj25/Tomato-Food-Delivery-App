'use client';

import Link from 'next/link';
import {
  Bike,
  ClipboardList,
  IndianRupee,
  Shield,
  Store,
  ArrowLeft,
  Star,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@/components/ui';
import { StatCard } from '@/components/restaurant/StatCard';
import { RESTAURANTS } from '@/data/mockData';
import { useHydrated } from '@/hooks/useHydrated';
import { ORDER_STATUS_META } from '@/lib/constants';
import { formatCurrency, formatDateTime } from '@/lib/formatters';
import { useOrdersStore, useRiderStore } from '@/stores';

export default function AdminDashboardPage() {
  const hydrated = useHydrated();
  const orders = useOrdersStore((state) => state.orders);
  const riders = useRiderStore((state) => state.riders);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.total, 0);
  const activeRiders = riders.filter((r) => r.status !== 'offline');
  const openRestaurants = RESTAURANTS.filter((r) => r.isOpen);
  const activeOrdersCount = orders.filter(
    (o) => !['delivered', 'cancelled'].includes(o.status)
  ).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-tomato-500 text-white shadow-sm">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-gray-900">
                Tomato Admin Console
              </h1>
              <p className="text-xs text-gray-500">
                Platform-wide operations, restaurants, riders &amp; order telemetry
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/restaurant/dashboard">
              <Button size="sm" variant="outline">
                Restaurant Portal
              </Button>
            </Link>
            <Link href="/rider/dashboard">
              <Button size="sm" variant="outline">
                Rider Portal
              </Button>
            </Link>
            <Link href="/">
              <Button size="sm" variant="ghost">
                <ArrowLeft className="h-4 w-4" />
                Customer App
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Orders"
            value={String(orders.length)}
            hint={`${activeOrdersCount} active right now`}
            icon={<ClipboardList className="h-5 w-5" />}
          />
          <StatCard
            label="Platform GMV"
            value={formatCurrency(totalRevenue)}
            hint="excluding cancelled orders"
            icon={<IndianRupee className="h-5 w-5" />}
            accentClass="bg-emerald-50 text-emerald-600"
          />
          <StatCard
            label="Active Riders"
            value={`${activeRiders.length} / ${riders.length}`}
            hint="online or on delivery"
            icon={<Bike className="h-5 w-5" />}
            accentClass="bg-blue-50 text-blue-600"
          />
          <StatCard
            label="Restaurants"
            value={`${openRestaurants.length} / ${RESTAURANTS.length}`}
            hint="currently accepting orders"
            icon={<Store className="h-5 w-5" />}
            accentClass="bg-amber-50 text-amber-600"
          />
        </div>

        {/* Recent Orders Overview */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
            <CardDescription>Latest customer orders across all partner kitchens</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-gray-100">
              {orders.slice(0, 8).map((order) => {
                const meta = ORDER_STATUS_META[order.status];
                return (
                  <div
                    key={order.id}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-gray-900">
                          {order.orderNumber}
                        </span>
                        <Badge variant={meta.variant} dot>
                          {meta.label}
                        </Badge>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-gray-500">
                        {order.customerName} · {order.restaurantName} ·{' '}
                        {formatDateTime(order.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-extrabold text-gray-900">
                        {formatCurrency(order.total)}
                      </span>
                      <Link href={`/orders/${order.id}`}>
                        <Button size="sm" variant="outline">
                          View
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Restaurants & Riders Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Partner Restaurants</CardTitle>
              <CardDescription>Active kitchens onboarded on Tomato</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-gray-100">
              {RESTAURANTS.slice(0, 6).map((rest) => (
                <div key={rest.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-gray-900">{rest.name}</p>
                    <p className="truncate text-xs text-gray-500">
                      {rest.cuisine.slice(0, 2).join(', ')} · {rest.city}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-700">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {rest.rating.toFixed(1)}
                    </span>
                    <Badge variant={rest.isOpen ? 'success' : 'neutral'}>
                      {rest.isOpen ? 'Open' : 'Closed'}
                    </Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delivery Fleet</CardTitle>
              <CardDescription>Live rider status, zone, and capacity</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-gray-100">
              {riders.map((rider) => (
                <div key={rider.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-gray-900">{rider.name}</p>
                    <p className="truncate text-xs text-gray-500">
                      {rider.vehicleType} ({rider.vehicleNumber}) · {rider.zone}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs font-medium text-gray-600">
                      {rider.capacityUsed}/{rider.capacityMax} cap
                    </span>
                    <Badge
                      variant={
                        rider.status === 'online'
                          ? 'success'
                          : rider.status === 'busy'
                          ? 'warning'
                          : 'neutral'
                      }
                    >
                      {rider.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
