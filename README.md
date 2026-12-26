# Tomato — Real-Time Food Delivery Platform

Modular monolith food delivery backend and multi-portal frontend built for real-time dispatch, live tracking (SSE), geospatial rider matching (Redis GEO), idempotent state transitions, and webhook security.

## Live URLs
- **Frontend (Vercel):** https://tomato-food-delivery-app-five-mu.vercel.app/
- **Backend (Render):** https://tomato-backend-8wcp.onrender.com
- **API Docs (OpenAPI):** https://tomato-backend-8wcp.onrender.com/docs/
- **Health Check:** https://tomato-backend-8wcp.onrender.com/health

## Tech Stack
- **Backend:** Node.js, Express, TypeScript, Prisma, PostgreSQL (Neon), Redis (Upstash), BullMQ
- **Frontend:** Next.js, React, TypeScript, Tailwind CSS

## Local Setup
1. **Backend:** `cd backend && npm install && cp .env.example .env && npx prisma generate && npx prisma db push && npm run dev`
2. **Frontend:** `cd frontend && npm install && npm run dev`

## Environment Variables (backend/.env.example)
- `DATABASE_URL` — PostgreSQL connection string (Neon)
- `REDIS_URL` — Redis connection string (Upstash)
- `JWT_SECRET` — Secret for signing auth tokens
- `PAYMENT_WEBHOOK_SECRET` — HMAC secret for `/api/payments/webhook`
- `EVAL_ENABLED` — Enables `POST /api/eval/actors` when `true`

## Test Logins & Evaluation Hook
Create isolated test actors with JWTs via `POST /api/eval/actors` (`riders`, `restaurants`, `customers`, `near`, `rider_capacity`).

## Feature Status (M1–M7)
- **M1 (Health & Docs):** Done (`/health`, `/docs/`)
- **M2 (Orders, Idempotency & State Machine):** Done (`Idempotency-Key`, `400 ILLEGAL_STATUS_TRANSITION`)
- **M3 (Rider Location & Offline Detection):** Done (Redis GEO + 60s TTL)
- **M4 (Async Dispatch, 30s Timeout & Capacity):** Done (BullMQ, `409 OFFER_NOT_PENDING`, `409 RIDER_CAPACITY_REACHED`)
- **M5 (Live SSE Tracking & ETA):** Done (`/api/orders/:id/track`)
- **M6 (Payment Webhook Security & Replay Protection):** Done (HMAC verification, `401 INVALID_SIGNATURE`, `duplicate: true`)
- **M7 (AI Support Assistant):** Done (`/api/support/ask` with grounded fallback)

## AI Usage Log
- Used AI assistance for boilerplate scaffolding, debugging Prisma/Neon schema sync and zsh verification commands, structuring `README.md` and `ARCHITECTURE.md`, and running end-to-end smoke/concurrency test scripts.
- All endpoints, secrets rotation, deployments, and live test verifications were executed and confirmed manually.
