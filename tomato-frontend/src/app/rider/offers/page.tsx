'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BellRing, MapPin, Navigation, RotateCcw, Store } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Card, CardContent, EmptyState, Skeleton } from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { formatCurrency, formatDistance } from '@/lib/formatters';
import { useOrdersStore, useRiderStore } from '@/stores';

export default function RiderOffersPage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const offers = useRiderStore((state) => state.offers);
  const acceptOffer = useRiderStore((state) => state.acceptOffer);
  const rejectOffer = useRiderStore((state) => state.rejectOffer);
  const resetOffers = useRiderStore((state) => state.resetOffers);
  const activeRiderId = useRiderStore((state) => state.activeRiderId);
  const riders = useRiderStore((state) => state.riders);
  const assignRider = useOrdersStore((state) => state.assignRider);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!hydrated) return <Skeleton className="h-64 w-full" />;

  const rider = riders.find((r) => r.id === activeRiderId) ?? riders[0];
  const pendingOffers = offers.filter((o) => o.status === 'pending');

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-gray-900">Delivery Offers</h1>
          <p className="text-xs text-gray-500">Tap accept before the countdown expires.</p>
        </div>
        {pendingOffers.length === 0 && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              resetOffers();
              setElapsedSeconds(0);
              toast.info('Demo offers refreshed.');
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        )}
      </div>

      {pendingOffers.length === 0 ? (
        <EmptyState
          icon={<BellRing className="h-6 w-6" />}
          title="No pending offers right now"
          description="Stay online or refresh demo offers to preview incoming delivery requests."
          action={
            <Button
              size="sm"
              onClick={() => {
                resetOffers();
                setElapsedSeconds(0);
              }}
            >
              Load Demo Offers
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {pendingOffers.map((offer) => {
            const secondsLeft = Math.max(0, offer.expiresInSeconds - elapsedSeconds);
            const pct = Math.min(100, (secondsLeft / offer.expiresInSeconds) * 100);

            return (
              <Card key={offer.id} className="overflow-hidden border-tomato-200">
                <div className="h-1.5 w-full bg-gray-100">
                  <div
                    className={`h-full transition-all duration-1000 ${
                      secondsLeft <= 10 ? 'bg-red-500' : 'bg-tomato-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <CardContent className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <Badge variant="tomato">{offer.orderNumber}</Badge>
                      <p className="mt-1.5 text-2xl font-extrabold text-emerald-700">
                        {formatCurrency(offer.estimatedEarnings)}
                      </p>
                      {offer.tipEstimate ? (
                        <p className="text-[11px] font-medium text-emerald-600">
                          Includes est. {formatCurrency(offer.tipEstimate)} tip
                        </p>
                      ) : null}
                    </div>

                    <Badge variant={secondsLeft <= 10 ? 'danger' : 'warning'} dot>
                      {secondsLeft > 0 ? `${secondsLeft}s left` : 'Expired'}
                    </Badge>
                  </div>

                  <div className="space-y-2.5 rounded-xl bg-gray-50 p-3.5 text-sm">
                    <div className="flex items-start gap-2.5">
                      <Store className="mt-0.5 h-4 w-4 shrink-0 text-tomato-500" />
                      <div className="flex-1">
                        <p className="font-bold text-gray-900">Pickup: {offer.restaurantName}</p>
                        <p className="text-xs text-gray-500">{offer.restaurantAddress}</p>
                      </div>
                      <span className="text-xs font-semibold text-gray-700">
                        {formatDistance(offer.pickupDistanceKm)}
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5 border-t border-gray-200/70 pt-2.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div className="flex-1">
                        <p className="font-bold text-gray-900">Drop: {offer.customerArea}</p>
                        <p className="text-xs text-gray-500">{offer.itemsCount} items</p>
                      </div>
                      <span className="text-xs font-semibold text-gray-700">
                        {formatDistance(offer.deliveryDistanceKm)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={() => {
                        rejectOffer(offer.id);
                        toast.info(`Declined ${offer.orderNumber}`);
                      }}
                    >
                      Decline
                    </Button>
                    <Button
                      variant="success"
                      size="lg"
                      onClick={() => {
                        const accepted = acceptOffer(offer.id);
                        if (accepted) {
                          assignRider(accepted.orderId, {
                            id: rider.id,
                            name: rider.name,
                            phone: rider.phone,
                          });
                          toast.success(`Accepted ${accepted.orderNumber}!`);
                          router.push(`/rider/deliveries/${accepted.orderId}`);
                        }
                      }}
                    >
                      <Navigation className="h-4 w-4" />
                      Accept
                    </Button>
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
