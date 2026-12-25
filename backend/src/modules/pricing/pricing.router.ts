import { Router, Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/index.js';
import { calculateRoadDistance } from '../../utils/geo.js';
import { verifyAuth, requireRole, AuthenticatedRequest } from '../../middleware/auth.js';
import { PricingConfig, FareCalculationResult } from '../../shared/types.js';

export const pricingRouter = Router();

// Helper to calculate fare from config and distance
export function computeFare(
  config: PricingConfig,
  distanceKm: number,
  durationMinutes: number,
  routingMethod: 'osrm' | 'haversine_road_factor'
): FareCalculationResult {
  const distanceFare = distanceKm * config.pricePerKmUzs;
  const rawFare = config.baseFareUzs + distanceFare;
  const minimumFare = Math.max(rawFare, config.minimumFareUzs);
  
  // Round to nearest 500 UZS for clean local cash handling
  const finalFare = Math.ceil(minimumFare / 500) * 500;
  
  const platformCommission = Math.round(finalFare * (config.commissionPercent / 100));
  const driverEarnings = finalFare - platformCommission;

  return {
    distanceKm,
    durationMinutesEstimate: durationMinutes,
    baseFare: config.baseFareUzs,
    distanceFare: Math.round(distanceFare),
    calculatedFare: Math.round(rawFare),
    finalFare,
    commissionPercent: config.commissionPercent,
    platformCommission,
    driverEarnings,
    pricingConfigId: config.id,
    isEstimated: true,
    routingMethod
  };
}

// 1. Get Active Pricing Configuration
pricingRouter.get('/', (req, res, next) => {
  try {
    const config = db.prepare(`
      SELECT 
        id, name, service_area_id, base_fare_uzs as baseFareUzs,
        price_per_km_uzs as pricePerKmUzs, minimum_fare_uzs as minimumFareUzs,
        waiting_price_per_minute_uzs as waitingPricePerMinuteUzs,
        commission_percent as commissionPercent, is_active as isActive,
        created_at as createdAt, updated_at as updatedAt
      FROM pricing_configs
      WHERE is_active = 1
      LIMIT 1
    `).get();

    res.json({
      success: true,
      pricing: config
    });
  } catch (err) {
    next(err);
  }
});

// 2. Estimate Fare for Route
const EstimateFareSchema = z.object({
  pickup: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180)
  }),
  dest: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180)
  }),
  serviceAreaId: z.string().optional(),
  serviceClass: z.enum(['econom', 'comfort', 'cargo']).optional().default('econom')
});

pricingRouter.post('/estimate', async (req, res, next) => {
  try {
    const { pickup, dest, serviceAreaId, serviceClass } = EstimateFareSchema.parse(req.body);

    // Fetch applicable pricing config
    let rawConfig: any = null;
    if (serviceAreaId) {
      rawConfig = db.prepare(`
        SELECT 
          id, name, service_area_id, base_fare_uzs as baseFareUzs,
          price_per_km_uzs as pricePerKmUzs, minimum_fare_uzs as minimumFareUzs,
          waiting_price_per_minute_uzs as waitingPricePerMinuteUzs,
          commission_percent as commissionPercent, is_active as isActive,
          created_at as createdAt, updated_at as updatedAt
        FROM pricing_configs
        WHERE service_area_id = ? AND is_active = 1
      `).get(serviceAreaId);
    }

    if (!rawConfig) {
      rawConfig = db.prepare(`
        SELECT 
          id, name, service_area_id, base_fare_uzs as baseFareUzs,
          price_per_km_uzs as pricePerKmUzs, minimum_fare_uzs as minimumFareUzs,
          waiting_price_per_minute_uzs as waitingPricePerMinuteUzs,
          commission_percent as commissionPercent, is_active as isActive,
          created_at as createdAt, updated_at as updatedAt
        FROM pricing_configs
        WHERE is_active = 1
        LIMIT 1
      `).get();
    }

    if (!rawConfig) {
      res.status(500).json({ success: false, error: 'NO_ACTIVE_PRICING', message: 'Faol tarif konfiguratsiyasi topilmadi.' });
      return;
    }

    // Apply class multipliers
    let adjustedConfig = { ...rawConfig };
    if (serviceClass === 'comfort') {
      adjustedConfig.baseFareUzs = Math.round(rawConfig.baseFareUzs * 1.3);
      adjustedConfig.pricePerKmUzs = Math.round(rawConfig.pricePerKmUzs * 1.25);
      adjustedConfig.minimumFareUzs = Math.round(rawConfig.minimumFareUzs * 1.25);
    } else if (serviceClass === 'cargo') {
      adjustedConfig.baseFareUzs = Math.round(rawConfig.baseFareUzs * 1.6);
      adjustedConfig.pricePerKmUzs = Math.round(rawConfig.pricePerKmUzs * 1.4);
      adjustedConfig.minimumFareUzs = Math.round(rawConfig.minimumFareUzs * 1.5);
    }

    const { distanceKm, durationMinutesEstimate, method, geometry } = await calculateRoadDistance(pickup, dest);
    const result = computeFare(adjustedConfig, distanceKm, durationMinutesEstimate, method);

    res.json({
      success: true,
      estimate: {
        ...result,
        geometry,
        serviceClass
      }
    });
  } catch (err) {
    next(err);
  }
});

// 3. Admin: Update Pricing Configuration
const UpdatePricingSchema = z.object({
  name: z.string().min(2).optional(),
  baseFareUzs: z.number().nonnegative().optional(),
  pricePerKmUzs: z.number().nonnegative().optional(),
  minimumFareUzs: z.number().nonnegative().optional(),
  waitingPricePerMinuteUzs: z.number().nonnegative().optional(),
  commissionPercent: z.number().min(0).max(50).optional()
});

pricingRouter.put(
  '/:id',
  verifyAuth,
  requireRole('admin'),
  (req: AuthenticatedRequest, res: Response, next) => {
    try {
      const configId = req.params.id;
      const data = UpdatePricingSchema.parse(req.body);

      const existing: any = db.prepare('SELECT * FROM pricing_configs WHERE id = ?').get(configId);
      if (!existing) {
        res.status(404).json({ success: false, error: 'NOT_FOUND', message: 'Tarif konfiguratsiyasi topilmadi.' });
        return;
      }

      const now = new Date().toISOString();

      const updateTx = db.transaction(() => {
        db.prepare(`
          UPDATE pricing_configs
          SET name = COALESCE(?, name),
              base_fare_uzs = COALESCE(?, base_fare_uzs),
              price_per_km_uzs = COALESCE(?, price_per_km_uzs),
              minimum_fare_uzs = COALESCE(?, minimum_fare_uzs),
              waiting_price_per_minute_uzs = COALESCE(?, waiting_price_per_minute_uzs),
              commission_percent = COALESCE(?, commission_percent),
              updated_at = ?
          WHERE id = ?
        `).run(
          data.name || null,
          data.baseFareUzs ?? null,
          data.pricePerKmUzs ?? null,
          data.minimumFareUzs ?? null,
          data.waitingPricePerMinuteUzs ?? null,
          data.commissionPercent ?? null,
          now,
          configId
        );

        // Audit Log
        db.prepare(`
          INSERT INTO admin_audit_logs (
            id, admin_id, admin_email, action, entity_type, entity_id,
            old_value, new_value, reason, timestamp
          ) VALUES (?, ?, ?, 'UPDATE_PRICING', 'pricing', ?, ?, ?, ?, ?)
        `).run(
          `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          req.user!.id,
          req.user!.phone,
          configId,
          JSON.stringify(existing),
          JSON.stringify(data),
          'Tarif stavkalari va komissiya parametri yangilandi',
          now
        );
      });

      updateTx();

      const updated = db.prepare('SELECT * FROM pricing_configs WHERE id = ?').get(configId);

      res.json({
        success: true,
        message: 'Tarif sozlamalari muvaffaqiyatli saqlandi.',
        pricing: updated
      });
    } catch (err) {
      next(err);
    }
  }
);
