import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { INITIAL_REVIEWS, MENU_ITEMS, RESTAURANTS } from '@/data/mockData';
import type { MenuItem, OpeningHours, Restaurant, RestaurantOffer, Review } from '@/types';

const PARTNER_RESTAURANT_ID = 'res-1';

const DEFAULT_HOURS: OpeningHours[] = [
  { day: 'Monday', open: '11:00', close: '23:00' },
  { day: 'Tuesday', open: '11:00', close: '23:00' },
  { day: 'Wednesday', open: '11:00', close: '23:00' },
  { day: 'Thursday', open: '11:00', close: '23:00' },
  { day: 'Friday', open: '11:00', close: '23:30' },
  { day: 'Saturday', open: '11:00', close: '23:30' },
  { day: 'Sunday', open: '11:30', close: '23:00' },
];

const INITIAL_OFFERS: RestaurantOffer[] = [
  {
    id: 'off-1',
    restaurantId: PARTNER_RESTAURANT_ID,
    code: 'SPICE50',
    title: '50% OFF up to ₹100',
    description: 'Valid on orders above ₹199 for lunch & dinner.',
    discountPercent: 50,
    minOrder: 199,
    validUntil: '2027-01-31T23:59:00.000Z',
    isActive: true,
  },
  {
    id: 'off-2',
    restaurantId: PARTNER_RESTAURANT_ID,
    code: 'BIRYANIFREE',
    title: 'Free Garlic Naan',
    description: 'Complimentary naan with any large Dum Biryani order above ₹399.',
    flatDiscount: 69,
    minOrder: 399,
    validUntil: '2027-02-15T23:59:00.000Z',
    isActive: false,
  },
];

const initialPartner = RESTAURANTS.find((r) => r.id === PARTNER_RESTAURANT_ID) ?? RESTAURANTS[0];
const initialMenu = MENU_ITEMS.filter((item) => item.restaurantId === PARTNER_RESTAURANT_ID);
const initialCategories = Array.from(new Set(initialMenu.map((item) => item.category)));
const initialReviews = INITIAL_REVIEWS.filter((rev) => rev.restaurantId === PARTNER_RESTAURANT_ID);

interface RestaurantPartnerState {
  restaurant: Restaurant;
  openingHours: OpeningHours[];
  menuItems: MenuItem[];
  categories: string[];
  offers: RestaurantOffer[];
  reviews: Review[];
  toggleOpenStatus: () => void;
  updateSettings: (data: Partial<Pick<Restaurant, 'name' | 'description' | 'phone' | 'email' | 'address' | 'city' | 'prepTimeMinutes' | 'deliveryFee' | 'minOrder' | 'image'>>) => void;
  updateOpeningHours: (hours: OpeningHours[]) => void;
  addMenuItem: (item: Omit<MenuItem, 'id' | 'restaurantId'>) => MenuItem;
  updateMenuItem: (id: string, data: Partial<Omit<MenuItem, 'id' | 'restaurantId'>>) => void;
  deleteMenuItem: (id: string) => void;
  toggleItemAvailability: (id: string) => void;
  addCategory: (name: string) => { ok: boolean; message?: string };
  deleteCategory: (name: string) => void;
  addOffer: (offer: Omit<RestaurantOffer, 'id' | 'restaurantId'>) => void;
  toggleOffer: (id: string) => void;
  deleteOffer: (id: string) => void;
  replyToReview: (reviewId: string, reply: string) => void;
}

export const useRestaurantStore = create<RestaurantPartnerState>()(
  persist(
    (set, get) => ({
      restaurant: initialPartner,
      openingHours: DEFAULT_HOURS,
      menuItems: initialMenu,
      categories: initialCategories,
      offers: INITIAL_OFFERS,
      reviews: initialReviews,

      toggleOpenStatus: () =>
        set((state) => ({
          restaurant: { ...state.restaurant, isOpen: !state.restaurant.isOpen },
        })),

      updateSettings: (data) =>
        set((state) => ({
          restaurant: { ...state.restaurant, ...data },
        })),

      updateOpeningHours: (hours) => set({ openingHours: hours }),

      addMenuItem: (draft) => {
        const newItem: MenuItem = {
          ...draft,
          id: `item-${Date.now()}`,
          restaurantId: get().restaurant.id,
        };
        set((state) => ({
          menuItems: [newItem, ...state.menuItems],
          categories: state.categories.includes(draft.category)
            ? state.categories
            : [...state.categories, draft.category],
        }));
        return newItem;
      },

      updateMenuItem: (id, data) =>
        set((state) => ({
          menuItems: state.menuItems.map((item) =>
            item.id === id ? { ...item, ...data } : item
          ),
          categories:
            data.category && !state.categories.includes(data.category)
              ? [...state.categories, data.category]
              : state.categories,
        })),

      deleteMenuItem: (id) =>
        set((state) => ({
          menuItems: state.menuItems.filter((item) => item.id !== id),
        })),

      toggleItemAvailability: (id) =>
        set((state) => ({
          menuItems: state.menuItems.map((item) =>
            item.id === id ? { ...item, isAvailable: !item.isAvailable } : item
          ),
        })),

      addCategory: (rawName) => {
        const name = rawName.trim();
        if (!name) return { ok: false, message: 'Category name cannot be empty.' };
        if (get().categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
          return { ok: false, message: 'Category already exists.' };
        }
        set((state) => ({ categories: [...state.categories, name] }));
        return { ok: true };
      },

      deleteCategory: (name) =>
        set((state) => ({
          categories: state.categories.filter((c) => c !== name),
        })),

      addOffer: (draft) => {
        const newOffer: RestaurantOffer = {
          ...draft,
          id: `off-${Date.now()}`,
          restaurantId: get().restaurant.id,
        };
        set((state) => ({ offers: [newOffer, ...state.offers] }));
      },

      toggleOffer: (id) =>
        set((state) => ({
          offers: state.offers.map((offer) =>
            offer.id === id ? { ...offer, isActive: !offer.isActive } : offer
          ),
        })),

      deleteOffer: (id) =>
        set((state) => ({
          offers: state.offers.filter((offer) => offer.id !== id),
        })),

      replyToReview: (reviewId, reply) =>
        set((state) => ({
          reviews: state.reviews.map((rev) =>
            rev.id === reviewId ? { ...rev, reply } : rev
          ),
        })),
    }),
    {
      name: 'tomato-restaurant-partner',
    }
  )
);
