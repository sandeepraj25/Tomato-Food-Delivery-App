import Redis from 'ioredis';
import { describe, expect, it, vi } from 'vitest';
import {
  findNearbyOnlineRiderIds,
  RIDER_HEARTBEAT_TTL_SECONDS,
  RIDERS_GEO_KEY,
  upsertRiderGeoLocation,
} from '../../src/modules/riders/riders.geo';
import { updateLocationSchema } from '../../src/modules/riders/riders.schema';

describe('Rider Location & Redis GEO Unit Tests', () => {
  it('validates lat/lng bounds strictly', () => {
    expect(updateLocationSchema.safeParse({ lat: 28.6139, lng: 77.209 }).success).toBe(true);
    expect(updateLocationSchema.safeParse({ lat: 95, lng: 77.209 }).success).toBe(false);
    expect(updateLocationSchema.safeParse({ lat: 28.6, lng: 190 }).success).toBe(false);
  });

  it('writes GEOADD (lng, lat) and 60s heartbeat TTL when rider is online', async () => {
    const pipelineMock = {
      geoadd: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
      hset: vi.fn().mockReturnThis(),
      zrem: vi.fn().mockReturnThis(),
      del: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue([]),
    };
    const redisMock = { pipeline: vi.fn(() => pipelineMock) } as unknown as Redis;

    await upsertRiderGeoLocation('rider-1', 28.6139, 77.209, true, redisMock);

    expect(pipelineMock.geoadd).toHaveBeenCalledWith(RIDERS_GEO_KEY, 77.209, 28.6139, 'rider-1');
    expect(pipelineMock.set).toHaveBeenCalledWith(
      'rider:heartbeat:rider-1',
      expect.any(String),
      'EX',
      RIDER_HEARTBEAT_TTL_SECONDS
    );
  });

  it('filters out stale/offline riders and lazily removes them from GEO index', async () => {
    const pipelineMock = {
      exists: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue([
        [null, 1], // rider-fresh alive
        [null, 0], // rider-stale expired
      ]),
    };
    const redisMock = {
      geosearch: vi.fn().mockResolvedValue([
        ['rider-fresh', '0.45'],
        ['rider-stale', '0.80'],
      ]),
      pipeline: vi.fn(() => pipelineMock),
      zrem: vi.fn().mockResolvedValue(1),
    } as unknown as Redis;

    const results = await findNearbyOnlineRiderIds(28.6139, 77.209, 10, 50, redisMock);

    expect(results).toEqual([{ riderId: 'rider-fresh', distanceKm: 0.45 }]);
    expect(redisMock.zrem).toHaveBeenCalledWith(RIDERS_GEO_KEY, 'rider-stale');
  });
});
