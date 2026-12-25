import { Router, Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/index.js';
import { isPointInsideRadius, reverseGeocode, searchPlaces, calculateRoadDistance } from '../../utils/geo.js';
import { verifyAuth, requireRole, AuthenticatedRequest } from '../../middleware/auth.js';

export const geoRouter = Router();

// 1. Reverse Geocode Coordinates
geoRouter.get('/reverse', async (req, res, next) => {
  try {
    const lat = parseFloat(req.query.lat as string);
    const lng = parseFloat(req.query.lng as string);

    if (isNaN(lat) || isNaN(lng)) {
      res.status(400).json({ success: false, message: 'Yaroqsiz koordinatalar' });
      return;
    }

    const address = await reverseGeocode(lat, lng);
    res.json({
      success: true,
      address,
      lat,
      lng
    });
  } catch (err) {
    next(err);
  }
});

// 2. Search Places in Pilot Area
geoRouter.get('/search', async (req, res, next) => {
  try {
    const q = (req.query.q as string || '').trim();
    if (!q || q.length < 2) {
      res.json({ success: true, results: [] });
      return;
    }

    const results = await searchPlaces(q);
    res.json({
      success: true,
      results
    });
  } catch (err) {
    next(err);
  }
});

// 3. Get All Service Areas
geoRouter.get('/service-areas', (req, res, next) => {
  try {
    const areas = db.prepare(`
      SELECT 
        id, code, name,
        name_uz as nameUz,
        name_ru as nameRu,
        name_en as nameEn,
        country, region, district, locality,
        center_lat as centerLat,
        center_lng as centerLng,
        radius_meters as radiusMeters,
        verification_status as verificationStatus,
        operational_status as operationalStatus,
        ambiguity_notes as ambiguityNotes,
        pricing_config_id as pricingConfigId,
        created_at as createdAt,
        updated_at as updatedAt,
        verified_at as verifiedAt,
        verified_by as verifiedBy
      FROM service_areas
      ORDER BY 
        CASE verification_status WHEN 'verified' THEN 1 WHEN 'pending_verification' THEN 2 ELSE 3 END,
        name_uz ASC
    `).all();

    res.json({
      success: true,
      serviceAreas: areas
    });
  } catch (err) {
    next(err);
  }
});

// 4. Calculate Street Route Polyline (OSRM Driving Geometry)
const CalculateRouteSchema = z.object({
  origin: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180)
  }),
  destination: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180)
  })
});

geoRouter.post('/route', async (req, res, next) => {
  try {
    const { origin, destination } = CalculateRouteSchema.parse(req.body);
    const result = await calculateRoadDistance(origin, destination);
    res.json({
      success: true,
      distanceKm: result.distanceKm,
      durationMinutes: result.durationMinutesEstimate,
      geometry: result.geometry,
      method: result.method
    });
  } catch (err) {
    next(err);
  }
});

// 2. Validate Coverage for Coordinates
const ValidateCoverageSchema = z.object({
  pickup: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180)
  }),
  dest: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180)
  })
});

geoRouter.post('/validate-coverage', (req, res, next) => {
  try {
    const { pickup, dest } = ValidateCoverageSchema.parse(req.body);

    // Validate coordinates are within geographic boundaries (Uzbekistan / Regional Road Network)
    const isPickupValid = pickup.lat >= 36.5 && pickup.lat <= 46.0 && pickup.lng >= 55.0 && pickup.lng <= 75.0;
    const isDestValid = dest.lat >= 36.5 && dest.lat <= 46.0 && dest.lng >= 55.0 && dest.lng <= 75.0;

    if (!isPickupValid || !isDestValid) {
      res.status(400).json({
        success: false,
        allowed: false,
        error: 'OUTSIDE_GEOGRAPHIC_BOUNDS',
        message: 'Kechirasiz, tanlangan koordinatalar xizmat koʻrsatish hududi doirasidan tashqarida.'
      });
      return;
    }

    const allAreas: any[] = db.prepare('SELECT * FROM service_areas').all();

    // Check Pickup against pilot areas
    let matchingPickupArea: any = null;
    let pendingPickupArea: any = null;

    for (const area of allAreas) {
      const inside = isPointInsideRadius(
        pickup.lat,
        pickup.lng,
        area.center_lat,
        area.center_lng,
        area.radius_meters
      );

      if (inside) {
        if (area.verification_status === 'pending_verification') {
          pendingPickupArea = area;
        } else if (area.verification_status === 'verified' && area.operational_status === 'active') {
          matchingPickupArea = area;
          break;
        }
      }
    }

    // Check Destination against pilot areas
    let matchingDestArea: any = null;
    let pendingDestArea: any = null;

    for (const area of allAreas) {
      const inside = isPointInsideRadius(
        dest.lat,
        dest.lng,
        area.center_lat,
        area.center_lng,
        area.radius_meters
      );

      if (inside) {
        if (area.verification_status === 'pending_verification') {
          pendingDestArea = area;
        } else if (area.verification_status === 'verified' && area.operational_status === 'active') {
          matchingDestArea = area;
          break;
        }
      }
    }

    // Taxi Aggregator: Any valid point A to point B is fully supported!
    res.json({
      success: true,
      allowed: true,
      isPilotAreaTrip: Boolean(matchingPickupArea || matchingDestArea),
      pickupArea: matchingPickupArea ? {
        id: matchingPickupArea.id,
        code: matchingPickupArea.code,
        name: matchingPickupArea.name_uz,
        district: matchingPickupArea.district
      } : {
        id: null,
        code: 'regional',
        name: 'Chiqish manzili',
        district: 'Andijon viloyati'
      },
      destArea: matchingDestArea ? {
        id: matchingDestArea.id,
        code: matchingDestArea.code,
        name: matchingDestArea.name_uz,
        district: matchingDestArea.district
      } : {
        id: null,
        code: 'regional',
        name: 'Borish manzili',
        district: 'Viloyat / Shahar'
      }
    });
  } catch (err) {
    next(err);
  }
});

// 3. Admin: Update Service Area (Verify, Activate, Change Radius, Add Notes)
const UpdateAreaSchema = z.object({
  verificationStatus: z.enum(['verified', 'pending_verification', 'rejected']).optional(),
  operationalStatus: z.enum(['active', 'inactive', 'temporarily_disabled', 'permanently_disabled']).optional(),
  radiusMeters: z.number().positive().max(50000).optional(),
  ambiguityNotes: z.string().optional(),
  centerLat: z.number().min(-90).max(90).optional(),
  centerLng: z.number().min(-180).max(180).optional()
});

geoRouter.patch(
  '/service-areas/:id',
  verifyAuth,
  requireRole('admin'),
  (req: AuthenticatedRequest, res: Response, next) => {
    try {
      const areaId = req.params.id;
      const data = UpdateAreaSchema.parse(req.body);

      const existing: any = db.prepare('SELECT * FROM service_areas WHERE id = ?').get(areaId);
      if (!existing) {
        res.status(404).json({ success: false, error: 'NOT_FOUND', message: 'Xizmat hududi topilmadi.' });
        return;
      }

      // Security check: Unverified areas cannot be set to 'active' without being 'verified'
      const newVerification = data.verificationStatus || existing.verification_status;
      const newOperational = data.operationalStatus || existing.operational_status;

      if (newOperational === 'active' && newVerification !== 'verified') {
        res.status(400).json({
          success: false,
          error: 'CANNOT_ACTIVATE_UNVERIFIED_AREA',
          message: 'Tasdiqlanmagan (unverified) hududni faollashtirib boʻlmaydi. Avval geografik verifikatsiyani yakunlang.'
        });
        return;
      }

      const now = new Date().toISOString();
      const verifiedAt = newVerification === 'verified' && existing.verification_status !== 'verified' ? now : existing.verified_at;
      const verifiedBy = newVerification === 'verified' && existing.verification_status !== 'verified' ? req.user!.id : existing.verified_by;

      const updateTx = db.transaction(() => {
        db.prepare(`
          UPDATE service_areas
          SET verification_status = ?,
              operational_status = ?,
              radius_meters = COALESCE(?, radius_meters),
              ambiguity_notes = COALESCE(?, ambiguity_notes),
              center_lat = COALESCE(?, center_lat),
              center_lng = COALESCE(?, center_lng),
              updated_at = ?,
              verified_at = ?,
              verified_by = ?
          WHERE id = ?
        `).run(
          newVerification,
          newOperational,
          data.radiusMeters || null,
          data.ambiguityNotes || null,
          data.centerLat || null,
          data.centerLng || null,
          now,
          verifiedAt,
          verifiedBy,
          areaId
        );

        // Audit Log
        db.prepare(`
          INSERT INTO admin_audit_logs (
            id, admin_id, admin_email, action, entity_type, entity_id,
            old_value, new_value, reason, timestamp
          ) VALUES (?, ?, ?, 'UPDATE_SERVICE_AREA', 'service_area', ?, ?, ?, ?, ?)
        `).run(
          `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          req.user!.id,
          req.user!.phone,
          areaId,
          JSON.stringify({ verification: existing.verification_status, operational: existing.operational_status, radius: existing.radius_meters }),
          JSON.stringify({ verification: newVerification, operational: newOperational, radius: data.radiusMeters || existing.radius_meters }),
          'Administrator tomonidan xizmat hududi yangilandi',
          now
        );
      });

      updateTx();

      const updated = db.prepare('SELECT * FROM service_areas WHERE id = ?').get(areaId);

      res.json({
        success: true,
        message: 'Xizmat hududi muvaffaqiyatli yangilandi.',
        serviceArea: updated
      });
    } catch (err) {
      next(err);
    }
  }
);
