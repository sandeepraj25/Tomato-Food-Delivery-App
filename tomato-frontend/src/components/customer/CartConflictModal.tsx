'use client';

import { ConfirmDialog } from '@/components/ui';

interface CartConflictModalProps {
  open: boolean;
  currentRestaurantName: string;
  newRestaurantName: string;
  onCancel: () => void;
  onReplace: () => void;
}

export function CartConflictModal({
  open,
  currentRestaurantName,
  newRestaurantName,
  onCancel,
  onReplace,
}: CartConflictModalProps) {
  return (
    <ConfirmDialog
      open={open}
      onClose={onCancel}
      onConfirm={onReplace}
      title="Replace items in cart?"
      description={`Your cart currently contains items from ${currentRestaurantName}. Would you like to clear it and add items from ${newRestaurantName} instead?`}
      confirmLabel="Clear & Add"
      cancelLabel="Keep Current"
      variant="primary"
    />
  );
}
