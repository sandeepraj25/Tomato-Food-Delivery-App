import { apiClient } from '@/lib/api-client';
import type { UserRole } from '@/types';
import { setStoredJwtToken } from './adapters';

export interface AuthUserResponse {
  token: string;
  user: {
    id: string;
    actorId?: string;
    name: string;
    email: string;
    phone?: string;
    role: 'CUSTOMER' | 'RESTAURANT' | 'RIDER' | 'ADMIN';
  };
}

export async function loginApi(email: string, password: string, role?: UserRole) {
  const res = await apiClient.post<{ success: boolean; data: AuthUserResponse }>(
    '/api/auth/login',
    {
      email,
      password,
      role: role ? role.toUpperCase() : undefined,
    }
  );
  setStoredJwtToken(res.data.token);
  return res.data;
}

export async function registerCustomerApi(input: {
  name: string;
  email: string;
  phone?: string;
  password: string;
}) {
  const res = await apiClient.post<{ success: boolean; data: AuthUserResponse }>(
    '/api/auth/register',
    input
  );
  setStoredJwtToken(res.data.token);
  return res.data;
}

export function logoutApi(): void {
  setStoredJwtToken(null);
}
