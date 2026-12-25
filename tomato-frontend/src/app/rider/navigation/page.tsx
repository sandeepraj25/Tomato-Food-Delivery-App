'use client';

import dynamic from 'next/dynamic';
import { MapPin, Navigation, Store, Info } from 'lucide-react';
import { Badge, Card, CardContent, Skeleton } from '@/components/ui';
import type { Coordinates } from '@/types';

const LeafletRouteMap = dynamic(() => import('@/components/tracking/LeafletRouteMap'), {
  ssr: false,
  loading: () => <Skeleton className="h-96 w-full rounded-2xl" />,
});

const RESTAURANT_COORDS: Coordinates = { lat: 28.6328, lng: 77.2197 };
const RIDER_COORDS: Coordinates = { lat: 28.622, lng: 77.224 };
const CUSTOMER_COORDS: Coordinates = { lat: 28.6095, lng: 77.2295 };

const ROUTE_LINE: Coordinates[] = [
  RESTAURANT_COORDS,
  { lat: 28.6275, lng: 77.2218 },
  RIDER_COORDS,
  { lat: 28.6155, lng: 77.2268 },
  CUSTOMER_COORDS,
];

export default function RiderNavigationPage() {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-gray-900">Route Navigation</h1>
          <p className="text-xs text-gray-500">Spice Route Kitchen → Golf Links Residency</p>
        </div>
        <Badge variant="warning" dot>
          Simulated Map
        </Badge>
      </div>

      <LeafletRouteMap
        center={RIDER_COORDS}
        markers={[
          {
            id: 'rest',
            position: RESTAURANT_COORDS,
            label: 'R',
            color: 'tomato',
            popupText: 'Pickup: Spice Route Kitchen (CP)',
          },
          {
            id: 'rider',
            position: RIDER_COORDS,
            label: 'V',
            color: 'blue',
            popupText: 'You (Simulated Location)',
          },
          {
            id: 'cust',
            position: CUSTOMER_COORDS,
            label: 'C',
            color: 'emerald',
            popupText: 'Dropoff: Golf Links Residency',
          },
        ]}
        polyline={ROUTE_LINE}
        heightClass="h-[420px]"
      />

      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-3.5 text-center">
            <p className="text-[11px] font-semibold uppercase text-gray-500">ETA</p>
            <p className="text-lg font-extrabold text-gray-900">11 min</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5 text-center">
            <p className="text-[11px] font-semibold uppercase text-gray-500">Remaining</p>
            <p className="text-lg font-extrabold text-gray-900">2.4 km</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5 text-center">
            <p className="text-[11px] font-semibold uppercase text-gray-500">Payout</p>
            <p className="text-lg font-extrabold text-emerald-700">₹65</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-2.5 text-sm">
          <div className="flex items-center gap-2.5">
            <Store className="h-4 w-4 text-tomato-500" />
            <span className="font-semibold text-gray-800">Pickup:</span>
            <span className="text-gray-600">Block B, Connaught Place</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Navigation className="h-4 w-4 text-blue-600" />
            <span className="font-semibold text-gray-800">Current:</span>
            <span className="text-gray-600">Janpath Road (Demo GPS point)</span>
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 text-emerald-600" />
            <span className="font-semibold text-gray-800">Dropoff:</span>
            <span className="text-gray-600">42, Golf Links Residency, New Delhi</span>
          </div>
          <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-2.5 text-xs text-amber-800">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Demo route uses static OpenStreetMap coordinates — not live device GPS. Full real-time
            tracking simulation is available under Customer Order Tracking.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
