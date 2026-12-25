'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Briefcase, Home, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Select,
  Skeleton,
} from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { useCustomerStore } from '@/stores';
import type { Address } from '@/types';

const addressSchema = z.object({
  label: z.enum(['Home', 'Work', 'Other']),
  recipientName: z.string().min(2, 'Enter recipient name.'),
  phone: z.string().min(10, 'Enter a valid phone number.'),
  street: z.string().min(5, 'Enter complete street address.'),
  landmark: z.string().optional(),
  city: z.string().min(2, 'Enter city.'),
  state: z.string().min(2, 'Enter state.'),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit pincode.'),
  isDefault: z.boolean(),
});

type AddressFormValues = z.infer<typeof addressSchema>;

export default function AddressesPage() {
  const hydrated = useHydrated();
  const { profile, addAddress, updateAddress, deleteAddress, setDefaultAddress } = useCustomerStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      label: 'Home',
      recipientName: '',
      phone: '',
      street: '',
      landmark: '',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '',
      isDefault: false,
    },
  });

  const openAddModal = () => {
    setEditing(null);
    reset({
      label: 'Home',
      recipientName: profile.name,
      phone: profile.phone,
      street: '',
      landmark: '',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '',
      isDefault: profile.addresses.length === 0,
    });
    setModalOpen(true);
  };

  const openEditModal = (address: Address) => {
    setEditing(address);
    reset({
      label: address.label,
      recipientName: address.recipientName,
      phone: address.phone,
      street: address.street,
      landmark: address.landmark ?? '',
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      isDefault: address.isDefault,
    });
    setModalOpen(true);
  };

  const onSubmit = (values: AddressFormValues) => {
    if (editing) {
      updateAddress(editing.id, values);
      toast.success('Address updated.');
    } else {
      addAddress(values);
      toast.success('New address saved.');
    }
    setModalOpen(false);
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-36 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/profile"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-tomato-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to profile
      </Link>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Saved Addresses</h1>
          <p className="text-sm text-gray-500">Manage delivery locations for faster checkout.</p>
        </div>
        <Button onClick={openAddModal}>
          <Plus className="h-4 w-4" />
          Add New Address
        </Button>
      </div>

      {profile.addresses.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-6 w-6" />}
          title="No saved addresses"
          description="Add a delivery address so you can breeze through checkout."
          action={
            <Button onClick={openAddModal}>
              <Plus className="h-4 w-4" />
              Add Address
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {profile.addresses.map((addr) => {
            const Icon = addr.label === 'Home' ? Home : addr.label === 'Work' ? Briefcase : MapPin;
            return (
              <Card key={addr.id} className={addr.isDefault ? 'border-tomato-300 ring-1 ring-tomato-100' : ''}>
                <CardContent className="flex h-full flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-gray-900">
                        <Icon className="h-4 w-4 text-tomato-500" />
                        {addr.label}
                      </span>
                      {addr.isDefault && <Badge variant="tomato">Default</Badge>}
                    </div>
                    <p className="text-sm font-medium text-gray-800">{addr.recipientName}</p>
                    <p className="text-sm text-gray-600">
                      {addr.street}
                      {addr.landmark ? `, ${addr.landmark}` : ''}
                    </p>
                    <p className="text-xs text-gray-500">
                      {addr.city}, {addr.state} — {addr.pincode}
                    </p>
                    <p className="text-xs text-gray-500">{addr.phone}</p>
                  </div>

                  <div className="flex items-center justify-between border-t border-gray-100 pt-3">
                    {!addr.isDefault ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-tomato-600"
                        onClick={() => {
                          setDefaultAddress(addr.id);
                          toast.success(`${addr.label} set as default address.`);
                        }}
                      >
                        Set as default
                      </Button>
                    ) : (
                      <span className="text-xs font-medium text-emerald-700">Selected for checkout</span>
                    )}

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Edit address"
                        onClick={() => openEditModal(addr)}
                      >
                        <Pencil className="h-4 w-4 text-gray-500" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Delete address"
                        onClick={() => setDeletingId(addr.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Address' : 'Add New Address'}
        size="lg"
      >
        <form id="address-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Label"
              options={[
                { value: 'Home', label: 'Home' },
                { value: 'Work', label: 'Work' },
                { value: 'Other', label: 'Other' },
              ]}
              {...register('label')}
            />
            <Input
              label="Recipient Name"
              error={errors.recipientName?.message}
              {...register('recipientName')}
            />
          </div>
          <Input
            label="Phone Number"
            error={errors.phone?.message}
            {...register('phone')}
          />
          <Input
            label="Street / Flat / Building"
            error={errors.street?.message}
            {...register('street')}
          />
          <Input
            label="Landmark (optional)"
            {...register('landmark')}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input label="City" error={errors.city?.message} {...register('city')} />
            <Input label="State" error={errors.state?.message} {...register('state')} />
            <Input label="Pincode" error={errors.pincode?.message} {...register('pincode')} />
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-gray-300 text-tomato-500 focus:ring-tomato-500"
              {...register('isDefault')}
            />
            Set as default delivery address
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Update Address' : 'Save Address'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingId)}
        onClose={() => setDeletingId(null)}
        onConfirm={() => {
          if (deletingId) {
            deleteAddress(deletingId);
            toast.info('Address removed.');
          }
          setDeletingId(null);
        }}
        title="Delete this address?"
        description="This saved address will be removed from your profile."
        confirmLabel="Delete"
      />
    </div>
  );
}
