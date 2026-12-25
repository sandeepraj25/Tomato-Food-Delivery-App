import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { INITIAL_CUSTOMER_PROFILE } from '@/data/customers';
import type { Address, Customer } from '@/types';

interface CustomerState {
  profile: Customer;
  updateProfile: (data: Pick<Customer, 'name' | 'email' | 'phone'>) => void;
  addAddress: (address: Omit<Address, 'id' | 'coordinates'>) => Address;
  updateAddress: (id: string, data: Omit<Address, 'id' | 'coordinates'>) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
}

export const useCustomerStore = create<CustomerState>()(
  persist(
    (set, get) => ({
      profile: INITIAL_CUSTOMER_PROFILE,

      updateProfile: (data) =>
        set((state) => ({
          profile: {
            ...state.profile,
            ...data,
          },
        })),

      addAddress: (data) => {
        const newAddress: Address = {
          ...data,
          id: `addr-${Date.now()}`,
          coordinates: { lat: 28.6139, lng: 77.209 }, // Demo default coords (New Delhi)
        };
        const current = get().profile.addresses;
        const shouldBeDefault = data.isDefault || current.length === 0;
        const nextAddresses = shouldBeDefault
          ? [...current.map((a) => ({ ...a, isDefault: false })), { ...newAddress, isDefault: true }]
          : [...current, newAddress];

        set((state) => ({
          profile: { ...state.profile, addresses: nextAddresses },
        }));
        return newAddress;
      },

      updateAddress: (id, data) =>
        set((state) => {
          const nextAddresses = state.profile.addresses.map((addr) => {
            if (addr.id === id) {
              return { ...addr, ...data };
            }
            return data.isDefault ? { ...addr, isDefault: false } : addr;
          });
          return { profile: { ...state.profile, addresses: nextAddresses } };
        }),

      deleteAddress: (id) =>
        set((state) => {
          const remaining = state.profile.addresses.filter((a) => a.id !== id);
          if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
            remaining[0] = { ...remaining[0], isDefault: true };
          }
          return { profile: { ...state.profile, addresses: remaining } };
        }),

      setDefaultAddress: (id) =>
        set((state) => ({
          profile: {
            ...state.profile,
            addresses: state.profile.addresses.map((a) => ({
              ...a,
              isDefault: a.id === id,
            })),
          },
        })),
    }),
    {
      name: 'tomato-customer-profile',
    }
  )
);
