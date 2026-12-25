import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { INITIAL_DELIVERY_OFFERS, INITIAL_RIDERS } from '@/data/riders';
import type { DeliveryOffer, Rider, RiderStatus } from '@/types';

interface RiderState {
  riders: Rider[];
  activeRiderId: string;
  offers: DeliveryOffer[];
  setRiderStatus: (riderId: string, status: RiderStatus) => void;
  toggleOnline: () => void;
  acceptOffer: (offerId: string) => DeliveryOffer | null;
  rejectOffer: (offerId: string) => void;
  resetOffers: () => void;
  recordDeliveryComplete: (earnings: number) => void;
}

export const useRiderStore = create<RiderState>()(
  persist(
    (set, get) => ({
      riders: INITIAL_RIDERS,
      activeRiderId: 'rider-1',
      offers: INITIAL_DELIVERY_OFFERS,

      setRiderStatus: (riderId, status) =>
        set((state) => ({
          riders: state.riders.map((r) => (r.id === riderId ? { ...r, status } : r)),
        })),

      toggleOnline: () =>
        set((state) => ({
          riders: state.riders.map((r) =>
            r.id === state.activeRiderId
              ? { ...r, status: r.status === 'offline' ? 'online' : 'offline' }
              : r
          ),
        })),

      acceptOffer: (offerId) => {
        const offer = get().offers.find((o) => o.id === offerId);
        if (!offer) return null;

        set((state) => ({
          offers: state.offers.map((o) =>
            o.id === offerId ? { ...o, status: 'accepted' } : o
          ),
          riders: state.riders.map((r) =>
            r.id === state.activeRiderId
              ? {
                  ...r,
                  status: 'busy',
                  currentOrderId: offer.orderId,
                  capacityUsed: Math.min(r.capacityMax, r.capacityUsed + 1),
                }
              : r
          ),
        }));

        return offer;
      },

      rejectOffer: (offerId) =>
        set((state) => ({
          offers: state.offers.map((o) =>
            o.id === offerId ? { ...o, status: 'rejected' } : o
          ),
        })),

      resetOffers: () => set({ offers: INITIAL_DELIVERY_OFFERS }),

      recordDeliveryComplete: (earnings) =>
        set((state) => ({
          riders: state.riders.map((r) =>
            r.id === state.activeRiderId
              ? {
                  ...r,
                  todayDeliveries: r.todayDeliveries + 1,
                  totalDeliveries: r.totalDeliveries + 1,
                  todayEarnings: r.todayEarnings + earnings,
                  capacityUsed: Math.max(0, r.capacityUsed - 1),
                  status: 'online',
                }
              : r
          ),
        })),
    }),
    {
      name: 'tomato-rider-state',
    }
  )
);
