# Architecture — Tomato Food Delivery Platform

## Overview
Tomato uses a modular monolith architecture separating API routing, domain services, async dispatch workers, and real-time tracking streams.

- Frontend (Vercel) -> REST / SSE -> Express API Server (Render)
- Orders & State Machine -> PostgreSQL (Neon) via Prisma
- Payment Webhook (HMAC) -> PostgreSQL idempotency ledger
- Rider Location Ingest -> Redis GEO (Upstash) + 60s TTL
- Dispatch Queue (BullMQ) -> Async Worker -> Offer creation (30s TTL)
- SSE Tracking Stream -> `/api/orders/:id/track` snapshot + updates
- AI Support Assistant -> `/api/support/ask` (grounded fallback)

## Data Model
- **User / Customer / Restaurant / Rider:** Role-based accounts; `Rider` tracks `capacity`, `isOnline`, and `lastSeenAt`.
- **Order & OrderItem:** Stores totals, payment status, delivery coordinates, and `Idempotency-Key` uniqueness.
- **OrderStatusHistory:** Audit trail of transitions (`PLACED` -> `ACCEPTED` -> `READY` -> `PICKED_UP` -> `DELIVERED`).
- **DeliveryOffer:** Async dispatch offers with `status` (`PENDING`, `ACCEPTED`, `EXPIRED`) and 30s `expiresAt`.
- **Delivery:** Enforces unique `orderId` to guarantee at most one rider assignment per order.

## Key Engineering Trade-Offs
1. **Modular Monolith:** Shared Prisma types and transactional consistency across orders, offers, and deliveries.
2. **Double Assignment & Capacity:** Atomic PostgreSQL transactions with row locks, unique `Delivery.orderId`, and `activeCount < capacity`.
3. **30s Offer Timeout:** Enforced server-side (`409 OFFER_NOT_PENDING`) to reject late or raced accepts.
4. **Redis GEO + 60s TTL:** Fast nearby rider queries with automatic offline filtering.
5. **SSE with Snapshot Fallback:** Works reliably behind Render/Vercel proxies for live order tracking.
6. **AI Support Fallback:** Deterministic grounded responses when `LLM_API_KEY` is empty (`usedFallback: true`).
