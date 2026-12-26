'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MapPin, Package, ShieldCheck, LogOut, ChevronRight, Mail, Phone, User } from 'lucide-react';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Skeleton,
} from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { useAuthStore, useCustomerStore, useOrdersStore } from '@/stores';

const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  email: z.string().email('Enter a valid email address.'),
  phone: z.string().min(10, 'Enter a valid phone number.'),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function ProfilePage() {
  const hydrated = useHydrated();
  const { profile, updateProfile } = useCustomerStore();
  const { session, demoLogin, logout } = useAuthStore();
  const orders = useOrdersStore((state) => state.orders);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
    },
  });

  useEffect(() => {
    if (!hydrated) return;
    reset({
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
    });
  }, [hydrated, profile, reset]);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-5xl space-y-5 px-4 py-8">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  const totalSpent = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.total, 0);

  const onSubmit = (values: ProfileFormValues) => {
    updateProfile(values);
    if (session?.role === 'customer') {
      demoLogin({ ...session, ...values });
    }
    toast.success('Profile updated successfully.');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Card */}
      <Card className="mb-6">
        <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-tomato-500 text-2xl font-extrabold text-white">
              {profile.name.charAt(0)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold text-gray-900 sm:text-2xl">{profile.name}</h1>
                <Badge variant="success" dot>
                  Active
                </Badge>
              </div>
              <p className="text-sm text-gray-500">{profile.email}</p>
              <p className="text-xs text-gray-400">Member since {formatDate(profile.joinedAt)}</p>
            </div>
          </div>

          <div className="flex gap-6 border-t border-gray-100 pt-4 sm:border-t-0 sm:pt-0">
            <div>
              <p className="text-xs font-medium text-gray-500">Orders</p>
              <p className="text-xl font-extrabold text-gray-900">{orders.length}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500">Total Spent</p>
              <p className="text-xl font-extrabold text-gray-900">{formatCurrency(totalSpent)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Edit Profile Form */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>Update your contact details for order updates and receipts.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Input
                label="Full Name"
                leftIcon={<User className="h-4 w-4" />}
                error={errors.name?.message}
                {...register('name')}
              />
              <Input
                label="Email Address"
                type="email"
                leftIcon={<Mail className="h-4 w-4" />}
                error={errors.email?.message}
                {...register('email')}
              />
              <Input
                label="Phone Number"
                type="tel"
                leftIcon={<Phone className="h-4 w-4" />}
                error={errors.phone?.message}
                {...register('phone')}
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => reset()} disabled={!isDirty}>
                  Discard
                </Button>
                <Button type="submit" disabled={!isDirty}>
                  Save Changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Quick Links & Settings */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Account Shortcuts</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 p-2">
              <Link
                href="/profile/addresses"
                className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <span className="flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 text-tomato-500" />
                  Saved Addresses ({profile.addresses.length})
                </span>
                <ChevronRight className="h-4 w-4 text-gray-400" />
              </Link>
              <Link
                href="/orders"
                className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <span className="flex items-center gap-2.5">
                  <Package className="h-4 w-4 text-tomato-500" />
                  Order History
                </span>
                <ChevronRight className="h-4 w-4 text-gray-400" />
              </Link>
              <Link
                href="/orders"
                prefetch={false}
                className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <span className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-tomato-500" />
                  Help & Support
                </span>
                <ChevronRight className="h-4 w-4 text-gray-400" />
              </Link>
            </CardContent>
          </Card>

          {session && (
            <Card>
              <CardContent className="space-y-3">
                <p className="text-xs text-gray-500">
                  Signed in as <span className="font-semibold text-gray-800">{session.email}</span>{' '}
                  (Demo session)
                </p>
                <Button
                  variant="outline"
                  fullWidth
                  className="border-red-200 text-red-600 hover:bg-red-50"
                  onClick={() => {
                    logout();
                    toast.success('Signed out of demo session.');
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  Log out
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
