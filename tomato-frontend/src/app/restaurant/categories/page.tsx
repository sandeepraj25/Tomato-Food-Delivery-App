'use client';

import { useState, type FormEvent } from 'react';
import { FolderKanban, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Skeleton } from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { useRestaurantStore } from '@/stores';

export default function RestaurantCategoriesPage() {
  const hydrated = useHydrated();
  const [name, setName] = useState('');

  const categories = useRestaurantStore((state) => state.categories);
  const menuItems = useRestaurantStore((state) => state.menuItems);
  const addCategory = useRestaurantStore((state) => state.addCategory);
  const deleteCategory = useRestaurantStore((state) => state.deleteCategory);

  if (!hydrated) return <Skeleton className="h-64 w-full" />;

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const res = addCategory(name);
    if (res.ok) {
      toast.success(`Category "${name.trim()}" added.`);
      setName('');
    } else {
      toast.error(res.message);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">Menu Categories</h1>
        <p className="text-sm text-gray-500">Organize your dishes into clear browsing sections.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add Category</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="flex gap-2.5">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Starters, Combos, Kebabs"
            />
            <Button type="submit">
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="divide-y divide-gray-100 p-0">
          {categories.map((cat) => {
            const count = menuItems.filter((item) => item.category === cat).length;
            return (
              <div key={cat} className="flex items-center justify-between px-5 py-4">
                <div className="flex items-center gap-3">
                  <FolderKanban className="h-4 w-4 text-tomato-500" />
                  <span className="text-sm font-bold text-gray-900">{cat}</span>
                  <Badge variant="neutral">{count} items</Badge>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete ${cat}`}
                  onClick={() => {
                    deleteCategory(cat);
                    toast.info(`Removed category "${cat}".`);
                  }}
                >
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
