'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Tag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  Modal,
  Skeleton,
  Switch,
} from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { formatCurrency } from '@/lib/formatters';
import { useRestaurantStore } from '@/stores';

const offerSchema = z.object({
  code: z.string().min(3, 'Code must be at least 3 characters.').max(16),
  title: z.string().min(3, 'Enter offer title.'),
  description: z.string().min(6, 'Enter brief description.'),
  minOrder: z.coerce.number().min(0),
});

type OfferFormValues = z.infer<typeof offerSchema>;

export default function RestaurantOffersPage() {
  const hydrated = useHydrated();
  const [modalOpen, setModalOpen] = useState(false);

  const offers = useRestaurantStore((state) => state.offers);
  const addOffer = useRestaurantStore((state) => state.addOffer);
  const toggleOffer = useRestaurantStore((state) => state.toggleOffer);
  const deleteOffer = useRestaurantStore((state) => state.deleteOffer);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<OfferFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(offerSchema) as any,
    defaultValues: { code: '', title: '', description: '', minOrder: 199 },
  });

  if (!hydrated) return <Skeleton className="h-64 w-full" />;

  const onSubmit = (values: OfferFormValues) => {
    addOffer({
      code: values.code.toUpperCase(),
      title: values.title,
      description: values.description,
      minOrder: values.minOrder,
      validUntil: '2027-03-31T23:59:00.000Z',
      isActive: true,
    });
    toast.success(`Offer ${values.code.toUpperCase()} created.`);
    reset();
    setModalOpen(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Offers & Discounts</h1>
          <p className="text-sm text-gray-500">Launch promotional codes to boost order volume.</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Create Offer
        </Button>
      </div>

      {offers.length === 0 ? (
        <EmptyState
          icon={<Tag className="h-6 w-6" />}
          title="No active offers"
          description="Create your first promotional campaign to attract more hungry customers."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {offers.map((offer) => (
            <Card key={offer.id}>
              <CardContent className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-tomato-500 px-2.5 py-0.5 text-xs font-bold text-white">
                      <Tag className="h-3 w-3" />
                      {offer.code}
                    </span>
                    <h3 className="text-base font-bold text-gray-900">{offer.title}</h3>
                  </div>
                  <Switch
                    size="sm"
                    checked={offer.isActive}
                    label={`Toggle ${offer.code}`}
                    onChange={() => {
                      toggleOffer(offer.id);
                      toast.info(`${offer.code} ${offer.isActive ? 'paused' : 'activated'}.`);
                    }}
                  />
                </div>
                <p className="text-sm text-gray-600">{offer.description}</p>
                <div className="flex items-center justify-between border-t border-gray-100 pt-3">
                  <div className="flex items-center gap-2">
                    <Badge variant={offer.isActive ? 'success' : 'neutral'} dot>
                      {offer.isActive ? 'Active' : 'Paused'}
                    </Badge>
                    <span className="text-xs text-gray-500">
                      Min order {formatCurrency(offer.minOrder)}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${offer.code}`}
                    onClick={() => {
                      deleteOffer(offer.id);
                      toast.info(`Deleted ${offer.code}.`);
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Promotional Offer">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Coupon Code" placeholder="FEAST25" error={errors.code?.message} {...register('code')} />
          <Input label="Offer Title" placeholder="25% OFF above ₹299" error={errors.title?.message} {...register('title')} />
          <Input label="Description" placeholder="Valid on weekend orders." error={errors.description?.message} {...register('description')} />
          <Input label="Minimum Order (₹)" type="number" error={errors.minOrder?.message} {...register('minOrder')} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Create Offer</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
