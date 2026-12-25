import { describe, it, expect } from 'vitest';
import { computeFare } from '../../src/modules/pricing/pricing.router.js';
import { PricingConfig } from '../../src/shared/types.js';

describe('Pricing Engine & Fare Calculation Unit Tests', () => {
  const samplePricingConfig: PricingConfig = {
    id: 'pricing_test',
    name: 'Test Pricing',
    baseFareUzs: 5000,
    pricePerKmUzs: 2000,
    minimumFareUzs: 8000,
    waitingPricePerMinuteUzs: 500,
    commissionPercent: 10.0,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  it('should enforce minimum fare when calculated distance fare is lower', () => {
    // 1 km: base 5,000 + 2,000 = 7,000 UZS, but minimum is 8,000 UZS
    const result = computeFare(samplePricingConfig, 1.0, 4, 'haversine_road_factor');

    expect(result.calculatedFare).toBe(7000);
    expect(result.finalFare).toBe(8000);
    expect(result.platformCommission).toBe(800); // 10% of 8,000
    expect(result.driverEarnings).toBe(7200);     // 8,000 - 800
  });

  it('should accurately calculate fare for longer distance and round up to 500 UZS step', () => {
    // 5.3 km: base 5,000 + (5.3 * 2,000 = 10,600) = 15,600 UZS
    // Rounded up to 500 UZS: 16,000 UZS
    const result = computeFare(samplePricingConfig, 5.3, 10, 'haversine_road_factor');

    expect(result.calculatedFare).toBe(15600);
    expect(result.finalFare).toBe(16000);
    expect(result.platformCommission).toBe(1600); // 10% of 16,000
    expect(result.driverEarnings).toBe(14400);    // 16,000 - 1,600
  });

  it('should calculate inter-district ride fare (e.g. Poytug to Paxtaobod ~ 23 km)', () => {
    // 23 km: base 5,000 + (23 * 2,000 = 46,000) = 51,000 UZS
    const result = computeFare(samplePricingConfig, 23.0, 35, 'haversine_road_factor');

    expect(result.calculatedFare).toBe(51000);
    expect(result.finalFare).toBe(51000);
    expect(result.platformCommission).toBe(5100);
    expect(result.driverEarnings).toBe(45900);
  });
});
