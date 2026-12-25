# Tomato Food Delivery Platform — Backend

Production-oriented modular monolith backend built with **Node.js, Express, TypeScript, PostgreSQL, Prisma, Redis (GEO + Pub/Sub), and BullMQ**.

## Features

- **JWT Auth & RBAC (`CUSTOMER`, `RESTAURANT`, `RIDER`, `ADMIN`)**
- **Idempotent Orders & Locked State Machine (`PLACED → ACCEPTED → READY → PICKED_UP → DELIVERED`)**
- **High-Frequency Rider Location Ingestion (`POST /api/riders/:id/location`)** with Redis GEO & 60s heartbeat TTL
- **Automatic BullMQ Rider Dispatch Engine** with 30-second offer expiry, fallback retries, atomic PostgreSQL capacity enforcement, and zero-double-assignment guarantees
- **Signed Payment Webhooks (`POST /api/payments/webhook`)** with raw-body HMAC-SHA256 verification, replay protection, and payment-before-acceptance enforcement
- **Real-Time SSE Tracking (`GET /api/orders/:id/track`)** multiplexed over Redis Pub/Sub
- **Grounded AI Customer Support (`POST /api/support/ask`)** with delay classification and deterministic fallback
- **OpenAPI / Swagger UI** at `GET /docs`

## Setup & Local Development

1. **Start PostgreSQL & Redis:**
   ```bash
   cd backend
   docker compose up -d
   ```

2. **Configure Environment:**
   ```bash
   cp .env.example .env
   npm install
   ```

3. **Run Migrations & Seed:**
   ```bash
   npx prisma migrate dev --name init
   npx tsx scripts/seed.ts
   ```

4. **Start Development Server:**
   ```bash
   npm run dev
   ```
   API runs at `http://localhost:4000`, Swagger docs at `http://localhost:4000/docs`.

## Running Tests & Load Simulator

```bash
# Unit + Evaluation guard tests (no DB required)
npx vitest run tests/unit tests/evaluation

# Full test suite (requires PostgreSQL + Redis running)
npm test

# 100-rider / 300-order load simulator (requires server running with EVAL_ENABLED=true)
EVAL_ENABLED=true npx tsx scripts/simulate.ts
```

## Real-Time SSE Tracking Example

```bash
curl -N -H "Authorization: Bearer <CUSTOMER_JWT>" \
  http://localhost:4000/api/orders/<ORDER_ID>/track
```

Or in browser JavaScript:
```ts
const source = new EventSource(
  `http://localhost:4000/api/orders/${orderId}/track?token=${encodeURIComponent(jwt)}`
);

source.addEventListener('snapshot', (e) => console.log('Initial:', JSON.parse(e.data)));
source.addEventListener('location', (e) => console.log('Rider moved:', JSON.parse(e.data)));
source.addEventListener('status', (e) => console.log('Status:', JSON.parse(e.data)));
```

## Production Deployment

```bash
docker build -t tomato-backend .
docker run -p 4000:4000 --env-file .env tomato-backend
```
