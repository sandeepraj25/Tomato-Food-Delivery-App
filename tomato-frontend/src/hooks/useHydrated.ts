'use client';

import { useSyncExternalStore } from 'react';

const emptySubscribe = () => () => {};

/**
 * Hydration-safe check that returns false during SSR and true once mounted on the client.
 * Prevents React hydration mismatches when reading persisted Zustand (localStorage) state.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}
