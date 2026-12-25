'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Select, Textarea } from '@/components/ui';
import { useRestaurantStore } from '@/stores';
import type { MenuItem } from '@/types';

const menuItemSchema = z.object({
  name: z.string().min(2, 'Enter dish name.'),
  description: z.string().min(10, 'Add a brief description (at least 10 characters).'),
  category: z.string().min(2, 'Select or enter a category.'),
  price: z.coerce.number().min(10, 'Price must be at least ₹10.'),
  originalPrice: z.coerce.number().optional(),
  prepTimeMinutes: z.coerce.number().min(1).max(120).optional(),
  image: z.string().url('Enter a valid image URL.'),
  isVeg: z.boolean(),
  isAvailable: z.boolean(),
  isBestseller: z.boolean(),
});

type MenuItemFormValues = z.infer<typeof menuItemSchema>;

interface MenuItemFormProps {
  existingItem?: MenuItem;
}

export function MenuItemForm({ existingItem }: MenuItemFormProps) {
  const router = useRouter();
  const categories = useRestaurantStore((state) => state.categories);
  const addMenuItem = useRestaurantStore((state) => state.addMenuItem);
  const updateMenuItem = useRestaurantStore((state) => state.updateMenuItem);

  const categoryOptions = Array.from(
    new Set([...categories, ...(existingItem ? [existingItem.category] : []), 'Recommended', 'Main Course', 'Biryani', 'Breads', 'Beverages', 'Desserts'])
  ).map((c) => ({ value: c, label: c }));

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<MenuItemFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(menuItemSchema) as any,
    defaultValues: {
      name: existingItem?.name ?? '',
      description: existingItem?.description ?? '',
      category: existingItem?.category ?? categoryOptions[0]?.value ?? 'Main Course',
      price: existingItem?.price ?? 249,
      originalPrice: existingItem?.originalPrice,
      prepTimeMinutes: existingItem?.prepTimeMinutes ?? 15,
      image:
        existingItem?.image ??
        'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&h=450&fit=crop',
      isVeg: existingItem?.isVeg ?? true,
      isAvailable: existingItem?.isAvailable ?? true,
      isBestseller: existingItem?.isBestseller ?? false,
    },
  });

  const onSubmit = (values: MenuItemFormValues) => {
    const cleanOriginalPrice =
      values.originalPrice && values.originalPrice > values.price ? values.originalPrice : undefined;

    if (existingItem) {
      updateMenuItem(existingItem.id, { ...values, originalPrice: cleanOriginalPrice });
      toast.success(`${values.name} updated.`);
    } else {
      addMenuItem({ ...values, originalPrice: cleanOriginalPrice });
      toast.success(`${values.name} added to menu.`);
    }
    router.push('/restaurant/menu');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link
        href="/restaurant/menu"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-tomato-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to menu
      </Link>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">
            {existingItem ? `Edit Dish: ${existingItem.name}` : 'Add New Menu Item'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Dish Name" error={errors.name?.message} {...register('name')} />
              <Select
                label="Category"
                options={categoryOptions}
                error={errors.category?.message}
                {...register('category')}
              />
            </div>

            <Textarea
              label="Description"
              placeholder="Describe ingredients, flavor profile, and serving size..."
              error={errors.description?.message}
              {...register('description')}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Price (₹)"
                type="number"
                error={errors.price?.message}
                {...register('price')}
              />
              <Input
                label="Original Price (₹, optional)"
                type="number"
                {...register('originalPrice')}
              />
              <Input
                label="Prep Time (min)"
                type="number"
                {...register('prepTimeMinutes')}
              />
            </div>

            <Input
              label="Image URL"
              placeholder="https://images.unsplash.com/..."
              helperText="Use a valid https image URL (Unsplash is pre-configured)."
              error={errors.image?.message}
              {...register('image')}
            />

            <div className="grid grid-cols-1 gap-3 rounded-xl bg-gray-50 p-4 sm:grid-cols-3">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-800">
                <input type="checkbox" className="h-4 w-4 rounded text-emerald-600" {...register('isVeg')} />
                Vegetarian Dish
              </label>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-800">
                <input type="checkbox" className="h-4 w-4 rounded text-emerald-600" {...register('isAvailable')} />
                Available Now
              </label>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-800">
                <input type="checkbox" className="h-4 w-4 rounded text-amber-600" {...register('isBestseller')} />
                Mark Bestseller
              </label>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <Link href="/restaurant/menu">
                <Button variant="outline">Cancel</Button>
              </Link>
              <Button type="submit">{existingItem ? 'Save Changes' : 'Add Menu Item'}</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
