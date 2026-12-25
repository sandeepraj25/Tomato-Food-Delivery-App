'use client';

import Link from 'next/link';
import {
  ClipboardList,
  IndianRupee,
  Clock,
  CheckCircle2,
  Star,
  ArrowRight,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { toast } from 'sonner';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton } from '@/components/ui';
import { StatCard } from '@/components/restaurant/StatCard';
import { useHydrated } from '@/hooks/useHydrated';
import { ORDER_STATUS_META } from '@/lib/constants';
import { formatCurrency, formatDateTime } from '@/lib/formatters';
import { useOrdersStore, useRestaurantStore } from '@/stores';

const WEEKLY_SALES_DATA = [
  { day: 'Mon', revenue: 12400, orders: 28 },
  { day: 'Tue', revenue: 14800, orders: 34 },
  { day: 'Wed', revenue: 13200, orders: 30 },
  { day: 'Thu', revenue: 17900, orders: 41 },
  { day: 'Fri', revenue: 24500, orders: 56 },
  { day: 'Sat', revenue: 29800, orders: 68 },
  { day: 'Sun', revenue: 27100, orders: 61 },
];

export default function RestaurantDashboardPage() {
  const hydrated = useHydrated();
  const restaurant = useRestaurantStore((state) => state.restaurant);
  const allOrders = useOrdersStore((state) => state.orders);
  const updateOrderStatus = useOrdersStore((state) => state.updateOrderStatus);

  if (!hydrated) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  const orders = allOrders.filter((o) => o.restaurantId === restaurant.id);
  const pendingOrders = orders.filter((o) => o.status === 'pending' || o.status === 'confirmed' || o.status === 'preparing');
  const completedOrders = orders.filter((o) => o.status === 'delivered');
  const todayRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.total, 0) + 18420;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">
            Dashboard Overview
          </h1>
          <p className="text-sm text-gray-500">
            Live kitchen metrics and order queue for {restaurant.name}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link href="/restaurant/menu/add">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Add Dish
            </Button>
          </Link>
          <Link href="/restaurant/orders">
            <Button size="sm" variant="outline">
              Manage Orders
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Orders"
          value={String(orders.length + 318)}
          trend={{ value: '+12.4%', positive: true }}
          hint="vs last week"
          icon={<ClipboardList className="h-5 w-5" />}
        />
        <StatCard
          label="Today's Revenue"
          value={formatCurrency(todayRevenue)}
          trend={{ value: '+8.2%', positive: true }}
          hint="gross sales"
          icon={<IndianRupee className="h-5 w-5" />}
          accentClass="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Pending Orders"
          value={String(pendingOrders.length)}
          hint="needs attention"
          icon={<Clock className="h-5 w-5" />}
          accentClass="bg-amber-50 text-amber-600"
        />
        <StatCard
          label="Completed · Rating"
          value={`${completedOrders.length + 284} · ${restaurant.rating.toFixed(1)}`}
          hint={`${restaurant.reviewCount} reviews`}
          icon={<Star className="h-5 w-5" />}
          accentClass="bg-blue-50 text-blue-600"
        />
      </div>

      {/* Sales Chart & Quick Actions */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Weekly Sales Revenue</CardTitle>
              <CardDescription>Daily gross revenue (mock analytics data)</CardDescription>
            </div>
            <Badge variant="success" dot>
              +14.6% WoW
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={WEEKLY_SALES_DATA} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="tomatoArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#E53935" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#E53935" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                    tick={{ fontSize: 12, fill: '#6B7280' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val) => [formatCurrency(Number(val)), 'Revenue']}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E5E7EB',
                      boxShadow: '0 8px 20px rgba(0,0,0,0.08)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#E53935"
                    strokeWidth={2.5}
                    fill="url(#tomatoArea)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Kitchen Pulse</CardTitle>
            <CardDescription>Quick operational summary</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3.5">
              <div className="flex items-center gap-2.5 text-sm font-medium text-gray-700">
                <Clock className="h-4 w-4 text-amber-500" />
                Avg. Prep Time
              </div>
              <span className="text-sm font-bold text-gray-900">
                {restaurant.prepTimeMinutes} min
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3.5">
              <div className="flex items-center gap-2.5 text-sm font-medium text-gray-700">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Order Acceptance Rate
              </div>
              <span className="text-sm font-bold text-gray-900">98.2%</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3.5">
              <div className="flex items-center gap-2.5 text-sm font-medium text-gray-700">
                <Star className="h-4 w-4 text-amber-400" />
                Customer Rating
              </div>
              <span className="text-sm font-bold text-gray-900">{restaurant.rating.toFixed(1)} / 5</span>
            </div>

            <Link href="/restaurant/earnings" className="block pt-2">
              <Button variant="outline" fullWidth size="sm">
                View Earnings Report
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Orders</CardTitle>
            <CardDescription>Synced live with the customer order store</CardDescription>
          </div>
          <Link href="/restaurant/orders" className="text-xs font-semibold text-tomato-600 hover:underline">
            View all →
          </Link>
        </CardHeader>
        <CardContent className="divide-y divide-gray-100 p-0">
          {orders.length === 0 ? (
            <p className="p-6 text-center text-sm text-gray-500">
              No orders for {restaurant.name} yet. Place one from the Customer app!
            </p>
          ) : (
            orders.slice(0, 5).map((order) => {
              const meta = ORDER_STATUS_META[order.status];
              return (
                <div
                  key={order.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/restaurant/orders/${order.id}`}
                        className="text-sm font-bold text-gray-900 hover:text-tomato-600"
                      >
                        {order.orderNumber}
                      </Link>
                      <Badge variant={meta.variant} dot>
                        {meta.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-500">
                      {order.customerName} · {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </p>
                    <p className="text-[11px] text-gray-400">{formatDateTime(order.createdAt)}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-extrabold text-gray-900">
                      {formatCurrency(order.total)}
                    </span>
                    {order.status === 'pending' && (
                      <Button
                        size="sm"
                        onClick={() => {
                          updateOrderStatus(order.id, 'confirmed', 'Accepted by restaurant kitchen.');
                          toast.success(`Accepted ${order.orderNumber}`);
                        }}
                      >
                        Accept
                      </Button>
                    )}
                    {order.status === 'confirmed' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          updateOrderStatus(order.id, 'preparing', 'Started cooking in kitchen.');
                          toast.info(`Marked ${order.orderNumber} as Preparing`);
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
                          updateOrderStatus(order.id, 'ready_for_pickup', 'Packed and ready for rider.');
                          toast.success(`${order.orderNumber} ready for pickup!`);
                        }}
                      >
                        Mark Ready
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
