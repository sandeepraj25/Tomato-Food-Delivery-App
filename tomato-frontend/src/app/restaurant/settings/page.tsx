'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Skeleton,
  Switch,
  Textarea,
} from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { useRestaurantStore } from '@/stores';

const settingsSchema = z.object({
  name: z.string().min(2, 'Enter restaurant name.'),
  description: z.string().min(10, 'Add a brief description.'),
  phone: z.string().min(8, 'Enter valid phone.'),
  email: z.string().email('Enter valid email.').optional().or(z.literal('')),
  address: z.string().min(5, 'Enter street address.'),
  city: z.string().min(2, 'Enter city.'),
  prepTimeMinutes: z.coerce.number().min(5).max(90),
  deliveryFee: z.coerce.number().min(0).max(200),
  minOrder: z.coerce.number().min(0).max(2000),
  image: z.string().url('Enter valid image URL.'),
});

type SettingsValues = z.infer<typeof settingsSchema>;

export default function RestaurantSettingsPage() {
  const hydrated = useHydrated();
  const restaurant = useRestaurantStore((state) => state.restaurant);
  const openingHours = useRestaurantStore((state) => state.openingHours);
  const updateSettings = useRestaurantStore((state) => state.updateSettings);
  const updateOpeningHours = useRestaurantStore((state) => state.updateOpeningHours);
  const toggleOpenStatus = useRestaurantStore((state) => state.toggleOpenStatus);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SettingsValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(settingsSchema) as any,
  });

  useEffect(() => {
    if (!hydrated) return;
    reset({
      name: restaurant.name,
      description: restaurant.description ?? '',
      phone: restaurant.phone,
      email: restaurant.email ?? '',
      address: restaurant.address,
      city: restaurant.city,
      prepTimeMinutes: restaurant.prepTimeMinutes,
      deliveryFee: restaurant.deliveryFee,
      minOrder: restaurant.minOrder,
      image: restaurant.image,
    });
  }, [hydrated, restaurant, reset]);

  if (!hydrated) return <Skeleton className="h-96 w-full" />;

  const onSubmit = (values: SettingsValues) => {
    updateSettings(values);
    toast.success('Restaurant settings saved.');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">Restaurant Settings</h1>
        <p className="text-sm text-gray-500">Manage profile info, delivery settings, and operating hours.</p>
      </div>

      <Card>
        <CardContent className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-gray-900">Accepting Online Orders</p>
            <p className="text-xs text-gray-500">Turn off temporarily if the kitchen is at full capacity.</p>
          </div>
          <Switch
            checked={restaurant.isOpen}
            label="Toggle accepting orders"
            onChange={() => {
              toggleOpenStatus();
              toast.info(restaurant.isOpen ? 'Store paused.' : 'Store is now open.');
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Restaurant Profile & Delivery</CardTitle>
          <CardDescription>Displayed on your customer storefront page</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Restaurant Name" error={errors.name?.message} {...register('name')} />
              <Input label="Contact Phone" error={errors.phone?.message} {...register('phone')} />
            </div>
            <Textarea label="Description" error={errors.description?.message} {...register('description')} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
              <Input label="City" error={errors.city?.message} {...register('city')} />
            </div>
            <Input label="Street Address" error={errors.address?.message} {...register('address')} />
            <Input label="Cover Image URL" error={errors.image?.message} {...register('image')} />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input label="Avg. Prep Time (min)" type="number" error={errors.prepTimeMinutes?.message} {...register('prepTimeMinutes')} />
              <Input label="Delivery Fee (₹)" type="number" error={errors.deliveryFee?.message} {...register('deliveryFee')} />
              <Input label="Min Order (₹)" type="number" error={errors.minOrder?.message} {...register('minOrder')} />
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit">Save Settings</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Opening Hours</CardTitle>
          <CardDescription>Weekly operating schedule</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {openingHours.map((slot, index) => (
            <div
              key={slot.day}
              className="flex flex-col gap-2 rounded-xl border border-gray-100 bg-gray-50/70 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="w-28 text-sm font-semibold text-gray-800">{slot.day}</span>
              <div className="flex items-center gap-2 text-sm">
                <input
                  type="time"
                  value={slot.open}
                  disabled={slot.isClosed}
                  onChange={(e) => {
                    const next = openingHours.map((h, i) =>
                      i === index ? { ...h, open: e.target.value } : h
                    );
                    updateOpeningHours(next);
                  }}
                  className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs"
                />
                <span className="text-gray-400">to</span>
                <input
                  type="time"
                  value={slot.close}
                  disabled={slot.isClosed}
                  onChange={(e) => {
                    const next = openingHours.map((h, i) =>
                      i === index ? { ...h, close: e.target.value } : h
                    );
                    updateOpeningHours(next);
                  }}
                  className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs"
                />
              </div>
              <Switch
                size="sm"
                checked={!slot.isClosed}
                label={`Open on ${slot.day}`}
                onChange={() => {
                  const next = openingHours.map((h, i) =>
                    i === index ? { ...h, isClosed: !h.isClosed } : h
                  );
                  updateOpeningHours(next);
                }}
              />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
