import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  FREE_DELIVERY_THRESHOLD,
  MOCK_COUPONS,
  PLATFORM_FEE,
  TAX_RATE,
} from '@/lib/constants';
import type { CartItem, CartSummary, SelectedCustomization } from '@/types';

interface AddItemPayload {
  menuItemId: string;
  restaurantId: string;
  restaurantName: string;
  restaurantSlug: string;
  name: string;
  image: string;
  isVeg: boolean;
  basePrice: number;
  quantity?: number;
  customizations?: SelectedCustomization[];
}

interface CartState {
  restaurantId: string | null;
  restaurantName: string | null;
  restaurantSlug: string | null;
  items: CartItem[];
  couponCode: string | null;
  addItem: (payload: AddItemPayload) => { ok: true } | { ok: false; conflictRestaurant: string };
  replaceCartAndAdd: (payload: AddItemPayload) => void;
  updateQuantity: (cartKey: string, delta: number) => void;
  removeItem: (cartKey: string) => void;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;
  clearCart: () => void;
}

function buildCartKey(menuItemId: string, customizations: SelectedCustomization[] = []): string {
  const sig = customizations
    .map((c) => `${c.groupId}:${[...c.optionIds].sort().join(',')}`)
    .sort()
    .join('|');
  return sig ? `${menuItemId}__${sig}` : menuItemId;
}

export function calculateCartSummary(items: CartItem[], couponCode: string | null): CartSummary {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  if (items.length === 0) {
    return {
      itemCount: 0,
      subtotal: 0,
      deliveryFee: 0,
      platformFee: 0,
      taxes: 0,
      discount: 0,
      total: 0,
    };
  }

  let deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : 29;
  let discount = 0;

  if (couponCode) {
    const coupon = MOCK_COUPONS.find((c) => c.code === couponCode.toUpperCase());
    if (coupon && subtotal >= coupon.minOrder) {
      if (coupon.discountType === 'percent') {
        discount = Math.min(Math.round((subtotal * coupon.value) / 100), coupon.maxDiscount);
      } else if (coupon.discountType === 'flat') {
        discount = Math.min(coupon.value, subtotal);
      } else if (coupon.discountType === 'free_delivery') {
        discount = deliveryFee;
        deliveryFee = 0;
      }
    }
  }

  const platformFee = PLATFORM_FEE;
  const taxes = Math.round(subtotal * TAX_RATE);
  const total = Math.max(0, subtotal - (couponCode === 'FREEDEL' ? 0 : discount) + deliveryFee + platformFee + taxes);

  return {
    itemCount,
    subtotal,
    deliveryFee,
    platformFee,
    taxes,
    discount,
    total,
  };
}

function createCartItem(payload: AddItemPayload): CartItem {
  const customizations = payload.customizations ?? [];
  const extraPrice = customizations.reduce((sum, c) => sum + c.extraPrice, 0);
  return {
    cartKey: buildCartKey(payload.menuItemId, customizations),
    menuItemId: payload.menuItemId,
    restaurantId: payload.restaurantId,
    restaurantName: payload.restaurantName,
    restaurantSlug: payload.restaurantSlug,
    name: payload.name,
    image: payload.image,
    isVeg: payload.isVeg,
    unitPrice: payload.basePrice + extraPrice,
    quantity: payload.quantity ?? 1,
    customizations,
  };
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      restaurantId: null,
      restaurantName: null,
      restaurantSlug: null,
      items: [],
      couponCode: null,

      addItem: (payload) => {
        const state = get();
        if (state.restaurantId && state.restaurantId !== payload.restaurantId && state.items.length > 0) {
          return {
            ok: false,
            conflictRestaurant: state.restaurantName ?? 'another restaurant',
          };
        }

        const newItem = createCartItem(payload);
        const existing = state.items.find((item) => item.cartKey === newItem.cartKey);

        set({
          restaurantId: payload.restaurantId,
          restaurantName: payload.restaurantName,
          restaurantSlug: payload.restaurantSlug,
          items: existing
            ? state.items.map((item) =>
                item.cartKey === newItem.cartKey
                  ? { ...item, quantity: item.quantity + newItem.quantity }
                  : item
              )
            : [...state.items, newItem],
        });

        return { ok: true };
      },

      replaceCartAndAdd: (payload) => {
        const newItem = createCartItem(payload);
        set({
          restaurantId: payload.restaurantId,
          restaurantName: payload.restaurantName,
          restaurantSlug: payload.restaurantSlug,
          items: [newItem],
          couponCode: null,
        });
      },

      updateQuantity: (cartKey, delta) => {
        const state = get();
        const updated = state.items
          .map((item) =>
            item.cartKey === cartKey ? { ...item, quantity: item.quantity + delta } : item
          )
          .filter((item) => item.quantity > 0);

        if (updated.length === 0) {
          set({
            restaurantId: null,
            restaurantName: null,
            restaurantSlug: null,
            items: [],
            couponCode: null,
          });
          return;
        }

        set({ items: updated });
      },

      removeItem: (cartKey) => {
        const state = get();
        const updated = state.items.filter((item) => item.cartKey !== cartKey);
        if (updated.length === 0) {
          set({
            restaurantId: null,
            restaurantName: null,
            restaurantSlug: null,
            items: [],
            couponCode: null,
          });
          return;
        }
        set({ items: updated });
      },

      applyCoupon: (rawCode) => {
        const code = rawCode.trim().toUpperCase();
        const coupon = MOCK_COUPONS.find((c) => c.code === code);
        if (!coupon) {
          return { ok: false, message: 'Invalid coupon code. Try TOMATO50, SAVE120, or FREEDEL.' };
        }
        const subtotal = get().items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
        if (subtotal < coupon.minOrder) {
          return {
            ok: false,
            message: `Add items worth ₹${coupon.minOrder - subtotal} more to apply ${coupon.code}.`,
          };
        }
        set({ couponCode: coupon.code });
        return { ok: true, message: `Coupon ${coupon.code} applied!` };
      },

      removeCoupon: () => set({ couponCode: null }),

      clearCart: () =>
        set({
          restaurantId: null,
          restaurantName: null,
          restaurantSlug: null,
          items: [],
          couponCode: null,
        }),
    }),
    {
      name: 'tomato-cart',
    }
  )
);
