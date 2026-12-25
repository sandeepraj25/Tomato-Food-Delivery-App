'use client';

import { IndianRupee, Percent, Wallet, ArrowDownToLine } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { toast } from 'sonner';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { StatCard } from '@/components/restaurant/StatCard';
import { formatCurrency } from '@/lib/formatters';

const MONTHLY_PAYOUTS = [
  { month: 'Jul', gross: 142000, net: 116440 },
  { month: 'Aug', gross: 158000, net: 129560 },
  { month: 'Sep', gross: 164500, net: 134890 },
  { month: 'Oct', gross: 192000, net: 157440 },
  { month: 'Nov', gross: 205400, net: 168428 },
  { month: 'Dec', gross: 218900, net: 179498 },
];

const TRANSACTIONS = [
  { id: 'TXN-8812', period: 'Dec 15 – Dec 21', gross: 48200, commission: 8676, net: 39524, status: 'paid' as const },
  { id: 'TXN-8741', period: 'Dec 08 – Dec 14', gross: 45900, commission: 8262, net: 37638, status: 'paid' as const },
  { id: 'TXN-8680', period: 'Dec 01 – Dec 07', gross: 42150, commission: 7587, net: 34563, status: 'paid' as const },
  { id: 'TXN-8904', period: 'Current Cycle', gross: 18420, commission: 3315, net: 15105, status: 'pending' as const },
];

export default function RestaurantEarningsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Earnings & Payouts</h1>
          <p className="text-sm text-gray-500">
            Gross revenue, platform commission (18%), and bank settlement summary.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => toast.info('CSV payout statement export is a frontend demo action.')}
        >
          <ArrowDownToLine className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Gross Sales (Dec)"
          value={formatCurrency(218900)}
          trend={{ value: '+6.6%', positive: true }}
          hint="vs Nov"
          icon={<IndianRupee className="h-5 w-5" />}
        />
        <StatCard
          label="Platform Commission"
          value={formatCurrency(39402)}
          hint="18% standard rate"
          icon={<Percent className="h-5 w-5" />}
          accentClass="bg-amber-50 text-amber-600"
        />
        <StatCard
          label="Net Earnings"
          value={formatCurrency(179498)}
          hint="next payout Mon"
          icon={<Wallet className="h-5 w-5" />}
          accentClass="bg-emerald-50 text-emerald-600"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>6-Month Gross vs Net Earnings</CardTitle>
          <CardDescription>Mock revenue trends showing net settlement after commission</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_PAYOUTS} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                  tick={{ fontSize: 12, fill: '#6B7280' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val, name) => [
                    formatCurrency(Number(val)),
                    name === 'gross' ? 'Gross Sales' : 'Net Payout',
                  ]}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E5E7EB' }}
                />
                <Bar dataKey="gross" fill="#FCA5A5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="net" fill="#E53935" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Settlement History</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-gray-100 bg-gray-50/70 text-xs font-semibold uppercase text-gray-500">
              <tr>
                <th className="px-5 py-3">Settlement ID</th>
                <th className="px-5 py-3">Cycle</th>
                <th className="px-5 py-3">Gross</th>
                <th className="px-5 py-3">Commission (18%)</th>
                <th className="px-5 py-3">Net Payout</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {TRANSACTIONS.map((tx) => (
                <tr key={tx.id} className="hover:bg-gray-50/70">
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold text-gray-800">{tx.id}</td>
                  <td className="px-5 py-3.5 text-gray-700">{tx.period}</td>
                  <td className="px-5 py-3.5 font-medium text-gray-900">{formatCurrency(tx.gross)}</td>
                  <td className="px-5 py-3.5 text-gray-600">−{formatCurrency(tx.commission)}</td>
                  <td className="px-5 py-3.5 font-bold text-gray-900">{formatCurrency(tx.net)}</td>
                  <td className="px-5 py-3.5">
                    <Badge variant={tx.status === 'paid' ? 'success' : 'warning'} dot>
                      {tx.status === 'paid' ? 'Paid' : 'Pending'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
