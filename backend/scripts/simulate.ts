import crypto from 'crypto';
import { prisma } from '../src/config/database';
import { env } from '../src/config/env';

const BASE_URL = process.env.SIMULATE_BASE_URL ?? `http://127.0.0.1:${env.PORT}`;
const NUM_RIDERS = Number(process.env.SIM_RIDERS ?? 100);
const NUM_ORDERS = Number(process.env.SIM_ORDERS ?? 300);
const NUM_RESTAURANTS = 10;
const NUM_CUSTOMERS = 100;

interface EvalActorsResponse {
  riders: Array<{ id: string; token: string; capacity: number }>;
  restaurants: Array<{ id: string; token: string }>;
  customers: Array<{ id: string; token: string }>;
}

async function api<T>(
  path: string,
  options: { method?: string; token?: string; body?: unknown; headers?: Record<string, string> } = {}
): Promise<{ status: number; data: T }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await res.json()) as T;
  return { status: res.status, data };
}

function signWebhook(bodyStr: string): string {
  const t = Math.floor(Date.now() / 1000);
  const v1 = crypto
    .createHmac('sha256', env.PAYMENT_WEBHOOK_SECRET)
    .update(`${t}.${bodyStr}`)
    .digest('hex');
  return `t=${t},v1=${v1}`;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[idx];
}

async function runSimulation() {
  console.log(`Starting simulation: ${NUM_RIDERS} riders, ${NUM_ORDERS} orders against ${BASE_URL}`);

  const actorsRes = await api<EvalActorsResponse>('/api/eval/actors', {
    method: 'POST',
    body: {
      riders: NUM_RIDERS,
      restaurants: NUM_RESTAURANTS,
      customers: NUM_CUSTOMERS,
      near: { lat: 28.6139, lng: 77.209 },
      rider_capacity: 2,
    },
  });

  if (actorsRes.status !== 201) {
    throw new Error(`Failed to create eval actors (${actorsRes.status}): Ensure EVAL_ENABLED=true`);
  }

  const { riders, restaurants, customers } = actorsRes.data;
  const orderIds: string[] = [];
  const readyTimestamps = new Map<string, number>();
  const dispatchLatenciesMs: number[] = [];
  let assignmentFailures = 0;

  // Create orders, verify payment, accept, and transition to READY
  for (let i = 0; i < NUM_ORDERS; i++) {
    const customer = customers[i % customers.length];
    const restaurant = restaurants[i % restaurants.length];

    const orderRes = await api<{ id: string }>('/api/orders', {
      method: 'POST',
      token: customer.token,
      headers: { 'Idempotency-Key': `sim-${Date.now()}-${i}` },
      body: {
        restaurantId: restaurant.id,
        paymentMethod: 'ONLINE',
        total: 500,
        items: [{ name: 'Sim Biryani', quantity: 1, unitPrice: 500 }],
      },
    });

    if (orderRes.status !== 201) {
      assignmentFailures++;
      continue;
    }

    const orderId = orderRes.data.id;
    orderIds.push(orderId);

    const webhookBody = JSON.stringify({
      id: `sim_evt_${Date.now()}_${i}`,
      type: 'payment.succeeded',
      data: { order_id: orderId, amount: 500 },
    });

    await fetch(`${BASE_URL}/api/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Signature': signWebhook(webhookBody),
      },
      body: webhookBody,
    });

    await api(`/api/orders/${orderId}/status`, {
      method: 'POST',
      token: restaurant.token,
      body: { status: 'ACCEPTED' },
    });

    readyTimestamps.set(orderId, Date.now());
    await api(`/api/orders/${orderId}/status`, {
      method: 'POST',
      token: restaurant.token,
      body: { status: 'READY' },
    });
  }

  // Simulate moving riders & accepting/completing offers for up to 30 seconds
  const deadline = Date.now() + 30_000;
  const assignedOrders = new Set<string>();

  while (assignedOrders.size < orderIds.length && Date.now() < deadline) {
    await Promise.all(
      riders.map(async (rider) => {
        // Ping moving rider location
        await api(`/api/riders/${rider.id}/location`, {
          method: 'POST',
          token: rider.token,
          body: {
            lat: 28.6139 + (Math.random() - 0.5) * 0.01,
            lng: 77.209 + (Math.random() - 0.5) * 0.01,
            isOnline: true,
          },
        });

        const offersRes = await api<{ offers: Array<{ offer_id: string; order_id: string }> }>(
          `/api/riders/${rider.id}/offers`,
          { token: rider.token }
        );

        for (const offer of offersRes.data.offers ?? []) {
          const acc = await api(`/api/riders/${rider.id}/offers/${offer.offer_id}/accept`, {
            method: 'POST',
            token: rider.token,
          });

          if (acc.status === 200) {
            assignedOrders.add(offer.order_id);
            const readyAt = readyTimestamps.get(offer.order_id);
            if (readyAt) {
              dispatchLatenciesMs.push(Date.now() - readyAt);
            }
            // Complete delivery to free rider capacity for subsequent orders
            await api(`/api/orders/${offer.order_id}/status`, {
              method: 'POST',
              token: rider.token,
              body: { status: 'PICKED_UP' },
            });
            await api(`/api/orders/${offer.order_id}/status`, {
              method: 'POST',
              token: rider.token,
              body: { status: 'DELIVERED' },
            });
          }
        }
      })
    );

    await new Promise((r) => setTimeout(r, 250));
  }

  // Verify database invariants: zero duplicates, zero capacity violations
  const duplicateRows = await prisma.$queryRaw<Array<{ orderId: string; cnt: bigint }>>`
    SELECT "orderId", COUNT(*) as cnt FROM "Delivery"
    WHERE "orderId" = ANY(${orderIds})
    GROUP BY "orderId"
    HAVING COUNT(*) > 1
  `;

  const capacityViolations = await prisma.rider.count({
    where: {
      id: { in: riders.map((r) => r.id) },
      activeCount: { gt: 2 },
    },
  });

  dispatchLatenciesMs.sort((a, b) => a - b);
  const avgLatency =
    dispatchLatenciesMs.length > 0
      ? Math.round(dispatchLatenciesMs.reduce((a, b) => a + b, 0) / dispatchLatenciesMs.length)
      : 0;
  const p95Latency = percentile(dispatchLatenciesMs, 95);

  console.log('\n=== SIMULATION REPORT ===');
  console.log(`Orders created:        ${orderIds.length}`);
  console.log(`Orders assigned:       ${assignedOrders.size}`);
  console.log(
    `Assignment success:    ${((assignedOrders.size / Math.max(1, orderIds.length)) * 100).toFixed(2)}%`
  );
  console.log(`Unassigned orders:     ${orderIds.length - assignedOrders.size}`);
  console.log(`Creation failures:     ${assignmentFailures}`);
  console.log(`Avg dispatch latency:  ${avgLatency} ms`);
  console.log(`P95 dispatch latency:  ${p95Latency} ms`);
  console.log(`Duplicate assignments: ${duplicateRows.length}`);
  console.log(`Capacity violations:   ${capacityViolations}`);
}

runSimulation()
  .catch((err) => {
    console.error('Simulation failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
