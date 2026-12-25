'use client';

import { useRouter } from 'next/navigation';
import { Bike, FileCheck, LogOut, Phone, Star, Mail, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Skeleton } from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { formatDate } from '@/lib/formatters';
import { useAuthStore, useRiderStore } from '@/stores';

export default function RiderProfilePage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const riders = useRiderStore((state) => state.riders);
  const activeRiderId = useRiderStore((state) => state.activeRiderId);
  const logout = useAuthStore((state) => state.logout);

  if (!hydrated) return <Skeleton className="h-80 w-full" />;

  const rider = riders.find((r) => r.id === activeRiderId) ?? riders[0];

  return (
    <div className="space-y-5">
      <Card>
        <CardContent className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-tomato-500 text-2xl font-extrabold text-white">
            {rider.name.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-extrabold text-gray-900">{rider.name}</h1>
            <p className="flex items-center gap-1 text-xs font-semibold text-amber-600">
              <Star className="h-3.5 w-3.5 fill-current" />
              {rider.rating.toFixed(1)} rating · {rider.totalDeliveries} deliveries
            </p>
            <p className="text-xs text-gray-400">Partner since {formatDate(rider.joinedAt)}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Contact & Vehicle</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center gap-3 text-gray-700">
            <Phone className="h-4 w-4 text-gray-400" />
            {rider.phone}
          </div>
          <div className="flex items-center gap-3 text-gray-700">
            <Mail className="h-4 w-4 text-gray-400" />
            {rider.email}
          </div>
          <div className="flex items-center gap-3 text-gray-700">
            <MapPin className="h-4 w-4 text-gray-400" />
            {rider.zone}
          </div>
          <div className="flex items-center gap-3 text-gray-700">
            <Bike className="h-4 w-4 text-tomato-500" />
            <span className="font-semibold">{rider.vehicleType}</span> · {rider.vehicleNumber}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileCheck className="h-4 w-4 text-emerald-600" />
            Documents Verification
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-gray-100 p-0">
          {rider.documents.map((doc) => (
            <div key={doc.id} className="flex items-center justify-between px-5 py-3.5 text-sm">
              <div>
                <p className="font-semibold text-gray-900">{doc.type}</p>
                {doc.expiresAt && (
                  <p className="text-xs text-gray-400">Expires {formatDate(doc.expiresAt)}</p>
                )}
              </div>
              <Badge
                variant={
                  doc.status === 'verified'
                    ? 'success'
                    : doc.status === 'pending'
                    ? 'warning'
                    : 'danger'
                }
                dot
              >
                {doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <Button
        variant="outline"
        fullWidth
        className="border-red-200 text-red-600 hover:bg-red-50"
        onClick={() => {
          logout();
          toast.success('Signed out of Rider demo session.');
          router.push('/rider/login');
        }}
      >
        <LogOut className="h-4 w-4" />
        Sign Out
      </Button>
    </div>
  );
}
