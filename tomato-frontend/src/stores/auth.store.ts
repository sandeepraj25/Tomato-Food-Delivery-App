import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthSession, UserRole } from '@/types';

/**
 * DEMO / MOCK AUTH STORE ONLY.
 * This provides frontend role-preview & UI session state.
 * Do NOT treat this as real authentication or security authorization.
 * Real auth should use backend-verified JWT / HttpOnly session cookies.
 */
interface AuthState {
  session: AuthSession | null;
  demoLogin: (session: AuthSession) => void;
  switchPreviewRole: (role: UserRole) => void;
  logout: () => void;
}

const DEMO_USERS: Record<UserRole, AuthSession> = {
  customer: {
    userId: 'cust-1',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    phone: '+91 98765 43210',
    role: 'customer',
  },
  restaurant: {
    userId: 'owner-1',
    name: 'Meera Kapoor',
    email: 'meera@spiceroutekitchen.in',
    phone: '+91 98111 22334',
    role: 'restaurant',
  },
  rider: {
    userId: 'rider-1',
    name: 'Vikram Singh',
    email: 'vikram.rider@tomato.demo',
    phone: '+91 99222 33445',
    role: 'rider',
  },
  admin: {
    userId: 'admin-1',
    name: 'Priya Nair',
    email: 'priya.admin@tomato.demo',
    phone: '+91 98000 11223',
    role: 'admin',
  },
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      session: null,
      demoLogin: (session) => set({ session }),
      switchPreviewRole: (role) => set({ session: DEMO_USERS[role] }),
      logout: () => set({ session: null }),
    }),
    {
      name: 'tomato-demo-auth',
    }
  )
);
