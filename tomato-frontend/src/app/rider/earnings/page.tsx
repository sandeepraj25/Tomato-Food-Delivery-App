'use client';

import { IndianRupee, Bike, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Skeleton } from '@/components/ui';
import { StatCard } from '@/components/restaurant/StatCard';
import { RIDER_WEEKLY_EARNINGS } from '@/data/riders';
import { useHydrated } from '@/hooks/useHydrated';
import { formatCurrency } from '@/lib/formatters';
import { useRiderStore } from '@/stores';

export default function RiderEarningsPage() {
  const hydrated = useHydrated();
  const riders = useRiderStore((state) => state.riders);
  const activeRiderId = useRiderStore((state) => state.activeRiderId);

  if (!hydrated) return <Skeleton className="h-80 w-full" />;

  const rider = riders.find((r) => r.id === activeRiderId) ?? riders[0];
  const weeklyTotal = RIDER_WEEKLY_EARNINGS.reduce((sum, p) => sum + p.earnings, 0);
  const weeklyTrips = RIDER_WEEKLY_EARNINGS.reduce((sum, p) => sum + p.deliveries, 0);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-gray-900">Earnings Summary</h1>
        <p className="text-xs text-gray-500">Daily and weekly payouts including incentives (mock).</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Today"
          value={formatCurrency(rider.todayEarnings)}
          hint={`${rider.todayDeliveries} trips`}
          icon={<IndianRupee className="h-5 w-5" />}
          accentClass="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="This Week"
          value={formatCurrency(weeklyTotal)}
          hint={`${weeklyTrips} total trips`}
          icon={<TrendingUp className="h-5 w-5" />}
        />
        <StatCard
          label="Avg / Trip"
          value={formatCurrency(Math.round(weeklyTotal / weeklyTrips))}
          hint="incl. peak bonuses"
          icon={<Bike className="h-5 w-5" />}
          accentClass="bg-blue-50 text-blue-600"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Weekly Earnings Chart</CardTitle>
          <CardDescription>Daily trip payouts over the past 7 days</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={RIDER_WEEKLY_EARNINGS}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => `₹${v}`} tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value) => [formatCurrency(Number(value)), 'Earnings']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E5E7EB' }}
                />
                <Bar dataKey="earnings" fill="#E53935" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
