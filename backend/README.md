# Tomato Food Delivery Platform — Backend

Production-oriented modular monolith backend built with **Node.js, Express, TypeScript, PostgreSQL, Prisma, Redis (GEO + Pub/Sub), and BullMQ**.

## Live Deployments

- **Frontend (Vercel):** https://tomato-food-delivery-app-five-mu.vercel.app
- **Backend API (Render):** https://tomato-backend-8wcp.onrender.com
- **Health Check:** https://tomato-backend-8wcp.onrender.com/health
- **OpenAPI / Swagger UI:** https://tomato-backend-8wcp.onrender.com/docs

## Environment Variables

Configure these variables in `.env` (or in your Render dashboard):

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `DATABASE_URL` | Yes | — | PostgreSQL connection string (Neon/local) |
| `REDIS_URL` | Yes | — | Redis connection string (`rediss://...` for Upstash TLS) |
| `JWT_SECRET` | Yes | — | JWT signing secret (min 16 chars) |
| `JWT_EXPIRES_IN` | No | `7d` | JWT token expiration |
| `PORT` | No | `4000` | HTTP server port (`process.env.PORT` on Render) |
| `NODE_ENV` | No | `development` | `development` \| `test` \| `production` |
| `CORS_ORIGIN` | No | `http://localhost:3000` | Comma-separated allowed origins (include Vercel URL) |
| `EVAL_ENABLED` | No | `false` | Set `true` to enable `POST /api/eval/actors` (`ENABLE_EVAL_HOOKS` also supported as alias) |
| `PAYMENT_WEBHOOK_SECRET` | No | `whsec_aiopen_r2_test` | HMAC-SHA256 secret for `POST /api/payments/webhook` |
| `LLM_API_KEY` | No | `""` | Optional OpenAI-compatible key for `POST /api/support/ask` (falls back safely when empty) |
| `LLM_MODEL` | No | `gpt-4o-mini` | LLM model name for AI support |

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

## M1 Local Verification (curl)

Set `EVAL_ENABLED=true` in `.env` and start the server (`npm run dev`), then run:

1. **Create Evaluation Actors (201):**
   ```bash
   curl -s -X POST http://localhost:4000/api/eval/actors \
     -H "Content-Type: application/json" \
     -d '{"riders":1,"restaurants":1,"customers":1,"near":{"lat":28.6139,"lng":77.2090},"rider_capacity":2}'
   ```

2. **Missing / Invalid JWT (401 `UNAUTHORIZED`):**
   ```bash
   curl -s -X POST http://localhost:4000/api/orders -H "Content-Type: application/json" -d '{}'
   ```
   ```bash
   curl -s -X POST http://localhost:4000/api/orders \
     -H "Authorization: Bearer invalid.token" \
     -H "Content-Type: application/json" \
     -d '{}'
   ```

3. **Wrong Role (403 `FORBIDDEN`) — Rider calling `POST /api/orders`:**
   ```bash
   curl -s -X POST http://localhost:4000/api/orders \
     -H "Authorization: Bearer RIDER_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{}'
   ```

4. **Invalid Payload (400 `VALIDATION_ERROR`) — Customer calling `POST /api/orders` with `{}`:**
   ```bash
   curl -s -X POST http://localhost:4000/api/orders \
     -H "Authorization: Bearer CUSTOMER_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{}'
   ```

5. **OpenAPI Docs:**
   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" http://localhost:4000/docs/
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
