import { UserRole } from '@prisma/client';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app';
import { signAuthToken } from '../../src/modules/auth/auth.service';
import { createEvalActorsSchema } from '../../src/modules/eval/eval.schema';
import * as evalService from '../../src/modules/eval/eval.service';

const app = createApp();

describe('M1 Auth, Error Envelope, Swagger & Eval Hook Tests', () => {
  const originalEvalEnabled = process.env.EVAL_ENABLED;
  const originalEnableEvalHooks = process.env.ENABLE_EVAL_HOOKS;

  afterEach(() => {
    if (originalEvalEnabled === undefined) {
      delete process.env.EVAL_ENABLED;
    } else {
      process.env.EVAL_ENABLED = originalEvalEnabled;
    }
    if (originalEnableEvalHooks === undefined) {
      delete process.env.ENABLE_EVAL_HOOKS;
    } else {
      process.env.ENABLE_EVAL_HOOKS = originalEnableEvalHooks;
    }
    vi.restoreAllMocks();
  });

  it('blocks /api/eval/actors with 403 EVAL_DISABLED when EVAL_ENABLED is false', async () => {
    process.env.EVAL_ENABLED = 'false';

    const res = await request(app).post('/api/eval/actors').send({
      riders: 5,
      restaurants: 2,
      customers: 5,
      near: { lat: 28.6139, lng: 77.209 },
      rider_capacity: 2,
    });

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'EVAL_DISABLED',
        message: 'Evaluation endpoints are disabled',
        details: [],
      },
    });
  });

  it('allows /api/eval/actors when EVAL_ENABLED=true and returns 201 with usable JWTs', async () => {
    process.env.EVAL_ENABLED = 'true';

    const riderToken = signAuthToken({
      sub: 'u-r1',
      role: UserRole.RIDER,
      email: 'r1@tomato.eval',
      actorId: 'rider-1',
    });
    const restaurantToken = signAuthToken({
      sub: 'u-rest1',
      role: UserRole.RESTAURANT,
      email: 'rest1@tomato.eval',
      actorId: 'rest-1',
    });
    const customerToken = signAuthToken({
      sub: 'u-c1',
      role: UserRole.CUSTOMER,
      email: 'c1@tomato.eval',
      actorId: 'cust-1',
    });

    vi.spyOn(evalService, 'createEvalActors').mockResolvedValue({
      riders: [{ id: 'rider-1', token: riderToken, capacity: 2 }],
      restaurants: [{ id: 'rest-1', token: restaurantToken }],
      customers: [{ id: 'cust-1', token: customerToken }],
    });

    const res = await request(app).post('/api/eval/actors').send({
      riders: 1,
      restaurants: 1,
      customers: 1,
      near: { lat: 28.6139, lng: 77.209 },
      rider_capacity: 2,
    });

    expect(res.status).toBe(201);
    expect(res.body.riders[0].token).toBe(riderToken);
    expect(res.body.restaurants[0].token).toBe(restaurantToken);
    expect(res.body.customers[0].token).toBe(customerToken);
  });

  it('returns 401 UNAUTHORIZED on missing or invalid JWT', async () => {
    const missingRes = await request(app).post('/api/orders').send({});
    expect(missingRes.status).toBe(401);
    expect(missingRes.body).toEqual({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication token is required',
        details: [],
      },
    });

    const invalidRes = await request(app)
      .post('/api/orders')
      .set('Authorization', 'Bearer invalid.jwt.token')
      .send({});
    expect(invalidRes.status).toBe(401);
    expect(invalidRes.body).toEqual({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid or expired authentication token',
        details: [],
      },
    });
  });

  it('returns 403 FORBIDDEN when wrong role (RIDER) calls POST /api/orders', async () => {
    const riderToken = signAuthToken({
      sub: 'u-r1',
      role: UserRole.RIDER,
      email: 'r1@tomato.eval',
      actorId: 'rider-1',
    });

    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${riderToken}`)
      .send({});

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'FORBIDDEN',
        message: 'You do not have permission to perform this action',
        details: [],
      },
    });
  });

  it('returns 400 VALIDATION_ERROR when CUSTOMER calls POST /api/orders with {}', async () => {
    const customerToken = signAuthToken({
      sub: 'u-c1',
      role: UserRole.CUSTOMER,
      email: 'c1@tomato.eval',
      actorId: 'cust-1',
    });

    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toBe('Invalid request');
    expect(Array.isArray(res.body.error.details)).toBe(true);
    expect(res.body.error.details.length).toBeGreaterThan(0);
  });

  it('serves Swagger /docs and OpenAPI JSON /docs.json', async () => {
    const jsonRes = await request(app).get('/docs.json');
    expect(jsonRes.status).toBe(200);
    expect(jsonRes.body.openapi).toBe('3.0.3');

    const uiRes = await request(app).get('/docs/');
    expect(uiRes.status).toBe(200);
  });

  it('validates actor limits to prevent abuse', () => {
    expect(
      createEvalActorsSchema.safeParse({
        riders: 100,
        restaurants: 10,
        customers: 100,
        near: { lat: 28.6139, lng: 77.209 },
        rider_capacity: 2,
      }).success
    ).toBe(true);

    expect(
      createEvalActorsSchema.safeParse({
        riders: 9999,
        restaurants: 10,
        customers: 100,
        near: { lat: 28.6139, lng: 77.209 },
        rider_capacity: 2,
      }).success
    ).toBe(false);
  });
});
