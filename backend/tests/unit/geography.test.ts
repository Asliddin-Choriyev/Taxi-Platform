import { describe, it, expect, beforeAll } from 'vitest';
import { haversineDistanceKm, isPointInsideRadius } from '../../src/utils/geo.js';
import { db, initDatabase } from '../../src/db/index.js';
import { seedDatabase } from '../../src/db/seed.js';

describe('Geographic Service Area Validation Unit Tests', () => {
  beforeAll(() => {
    initDatabase();
    seedDatabase();
  });

  it('should accurately calculate distance between Poytug and Paxtaobod', () => {
    // Poytug: 40.8977 N, 72.2449 E
    // Paxtaobod: 40.9283 N, 72.4992 E
    const straightDist = haversineDistanceKm(40.8977, 72.2449, 40.9283, 72.4992);
    // Straight line distance is approximately 21-22 km
    expect(straightDist).toBeGreaterThan(20);
    expect(straightDist).toBeLessThan(25);
  });

  it('should verify all 5 initial target localities are present in the database', () => {
    const areas: any[] = db.prepare('SELECT code, verification_status, operational_status FROM service_areas').all();
    const codes = areas.map(a => a.code);

    expect(codes).toContain('poytug');
    expect(codes).toContain('tortkol');
    expect(codes).toContain('logumbek');
    expect(codes).toContain('paxtaobod');
    expect(codes).toContain('madaniyat');
  });

  it('should ensure To‘rtko‘l is flagged as pending_verification and inactive by default', () => {
    const tortkol: any = db.prepare("SELECT * FROM service_areas WHERE code = 'tortkol'").get();
    expect(tortkol).toBeDefined();
    expect(tortkol.verification_status).toBe('pending_verification');
    expect(tortkol.operational_status).toBe('inactive');
    expect(tortkol.ambiguity_notes).toContain('Qoraqalpogʻiston');
  });

  it('should correctly identify points inside and outside Poytug service area', () => {
    // Poytug center: 40.8977, 72.2449, radius 4000m
    const insidePoint = { lat: 40.8985, lng: 72.2460 }; // ~100m away
    const outsidePoint = { lat: 41.2995, lng: 69.2401 }; // Tashkent center (~280 km away)

    expect(isPointInsideRadius(insidePoint.lat, insidePoint.lng, 40.8977, 72.2449, 4000)).toBe(true);
    expect(isPointInsideRadius(outsidePoint.lat, outsidePoint.lng, 40.8977, 72.2449, 4000)).toBe(false);
  });
});
