import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { createEvalActorsSchema } from '../../src/modules/eval/eval.schema';

const app = createApp();

describe('Evaluation Endpoint & Guard Tests', () => {
  it('blocks /api/eval/actors when EVAL_ENABLED is false', async () => {
    const res = await request(app).post('/api/eval/actors').send({
      riders: 5,
      restaurants: 2,
      customers: 5,
      near: { lat: 28.6139, lng: 77.209 },
      rider_capacity: 2,
    });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('EVAL_DISABLED');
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
