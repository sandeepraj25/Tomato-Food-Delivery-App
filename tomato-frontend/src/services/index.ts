/**
 * Service Layer Entry Point
 *
 * Pattern:
 *   UI Component -> TanStack Query Hook (src/hooks/) -> Service Module (src/services/)
 *
 * In Phase 1 (NEXT_PUBLIC_USE_MOCK_API=true), hooks resolve from src/services/mock/.
 * When your Node.js + Express + Prisma backend is ready, implement matching functions
 * in src/services/api/ using apiClient (src/lib/api-client.ts) and toggle the flag.
 */
export const sleep = (ms = 250) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));
