import { describe, expect, it } from 'vitest';
import { calculateEtaMinutes, haversineDistanceKm } from '../../src/utils/geo';

describe('Geo & ETA Unit Tests', () => {
  it('calculates zero distance for identical coordinates', () => {
    expect(haversineDistanceKm(28.6139, 77.209, 28.6139, 77.209)).toBe(0);
  });

  it('calculates realistic city distance between Connaught Place and Khan Market (~3-4 km)', () => {
    const dist = haversineDistanceKm(28.6315, 77.2167, 28.6001, 77.227);
    expect(dist).toBeGreaterThan(3);
    expect(dist).toBeLessThan(4.5);
  });

  it('calculates sensible ETA with minimum 2 minutes', () => {
    expect(calculateEtaMinutes(0.1)).toBe(2);
    expect(calculateEtaMinutes(5, 10)).toBeGreaterThanOrEqual(23);
  });
});
