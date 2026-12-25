import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_CITY, SUPPORTED_CITIES } from '@/lib/constants';

interface LocationState {
  city: string;
  area: string;
  setLocation: (city: string, area: string) => void;
}

const defaultArea =
  SUPPORTED_CITIES.find((c) => c.name === DEFAULT_CITY)?.area ?? 'Connaught Place';

export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      city: DEFAULT_CITY,
      area: defaultArea,
      setLocation: (city, area) => set({ city, area }),
    }),
    {
      name: 'tomato-location',
    }
  )
);
