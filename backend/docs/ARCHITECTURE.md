# Tomato Backend Architecture

## 1. Modular Monolith Overview

- **Express HTTP Layer:** Request parsing (with `rawBody` capture for webhook HMAC verification), Zod validation, JWT/RBAC guards, rate limiting, and centralized error formatting.
- **PostgreSQL + Prisma:** Source of truth for orders, payments, riders, deliveries, and status history.
- **Redis:**
  - `GEOADD` / `GEOSEARCH` (`riders:geo`) for sub-millisecond proximity queries.
  - Heartbeat TTL keys (`rider:heartbeat:<id>`, 60s expiry) to filter out offline/stale riders.
  - Pub/Sub (`order:track:<orderId>`) multiplexed over a single subscriber connection for SSE fan-out.
- **BullMQ Workers:** Asynchronous `dispatch-orders` and `offer-timeouts` (30s delayed jobs) decoupled from HTTP request threads.

## 2. Concurrency & Zero-Double-Assignment Guarantees

1. `Delivery.orderId` has a PostgreSQL `UNIQUE` constraint — two riders can never be assigned to the same order.
2. `acceptOffer` locks `DeliveryOffer`, `Order`, and `Rider` rows with `SELECT ... FOR UPDATE` inside a single transaction, checks `offer.status === 'PENDING'` and `offer.expiresAt > NOW()`, and atomically increments `Rider.activeCount` only where `isOnline = true AND activeCount < capacity`.
3. Late acceptance after 30s expiry is rejected with `410 OFFER_EXPIRED`.

## 3. Target Capacity (50,000 Orders/Day)

- High-frequency 5s rider GPS pings write to Redis rather than PostgreSQL.
- SSE connections share one Redis Pub/Sub subscriber rather than polling the database.
- Dispatch runs asynchronously in BullMQ workers, which can be scaled horizontally without changing API routes.
