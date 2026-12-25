import { Router, Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/index.js';
import { calculateRoadDistance, isPointInsideRadius, haversineDistanceKm } from '../../utils/geo.js';
import { computeFare } from '../pricing/pricing.router.js';
import { verifyAuth, requireRole, AuthenticatedRequest } from '../../middleware/auth.js';
import { broadcastNewRideRequest, broadcastRideUpdate, broadcastDriverLocation } from '../../realtime/socket.js';
import { RideStatus } from '../../shared/types.js';

export const rideRouter = Router();

export function formatRide(r: any): any {
  if (!r) return null;
  return {
    ...r,
    id: r.id,
    passengerId: r.passenger_id ?? r.passengerId,
    passenger_id: r.passenger_id ?? r.passengerId,
    passengerName: r.passenger_name ?? r.passengerName,
    passenger_name: r.passenger_name ?? r.passengerName,
    passengerPhone: r.passenger_phone ?? r.passengerPhone,
    passenger_phone: r.passenger_phone ?? r.passengerPhone,
    driverId: r.driver_id ?? r.driverId,
    driver_id: r.driver_id ?? r.driverId,
    driverName: r.driver_name ?? r.driverName,
    driver_name: r.driver_name ?? r.driverName,
    driverPhone: r.driver_phone ?? r.driverPhone,
    driver_phone: r.driver_phone ?? r.driverPhone,
    pickupLat: r.pickup_lat !== undefined ? Number(r.pickup_lat) : (r.pickupLat !== undefined ? Number(r.pickupLat) : 0),
    pickup_lat: r.pickup_lat !== undefined ? Number(r.pickup_lat) : (r.pickupLat !== undefined ? Number(r.pickupLat) : 0),
    pickupLng: r.pickup_lng !== undefined ? Number(r.pickup_lng) : (r.pickupLng !== undefined ? Number(r.pickupLng) : 0),
    pickup_lng: r.pickup_lng !== undefined ? Number(r.pickup_lng) : (r.pickupLng !== undefined ? Number(r.pickupLng) : 0),
    pickupAddress: r.pickup_address ?? r.pickupAddress,
    pickup_address: r.pickup_address ?? r.pickupAddress,
    pickupLocalityId: r.pickup_locality_id ?? r.pickupLocalityId,
    pickup_locality_id: r.pickup_locality_id ?? r.pickupLocalityId,
    pickup: {
      lat: r.pickup_lat !== undefined ? Number(r.pickup_lat) : (r.pickupLat !== undefined ? Number(r.pickupLat) : 0),
      lng: r.pickup_lng !== undefined ? Number(r.pickup_lng) : (r.pickupLng !== undefined ? Number(r.pickupLng) : 0),
      address: r.pickup_address ?? r.pickupAddress ?? (r.pickup?.address || 'Chiqish manzili')
    },
    destLat: r.dest_lat !== undefined ? Number(r.dest_lat) : (r.destLat !== undefined ? Number(r.destLat) : 0),
    dest_lat: r.dest_lat !== undefined ? Number(r.dest_lat) : (r.destLat !== undefined ? Number(r.destLat) : 0),
    destLng: r.dest_lng !== undefined ? Number(r.dest_lng) : (r.destLng !== undefined ? Number(r.destLng) : 0),
    dest_lng: r.dest_lng !== undefined ? Number(r.dest_lng) : (r.destLng !== undefined ? Number(r.destLng) : 0),
    destAddress: r.dest_address ?? r.destAddress,
    dest_address: r.dest_address ?? r.destAddress,
    destLocalityId: r.dest_locality_id ?? r.destLocalityId,
    dest_locality_id: r.dest_locality_id ?? r.destLocalityId,
    destination: {
      lat: r.dest_lat !== undefined ? Number(r.dest_lat) : (r.destLat !== undefined ? Number(r.destLat) : 0),
      lng: r.dest_lng !== undefined ? Number(r.dest_lng) : (r.destLng !== undefined ? Number(r.destLng) : 0),
      address: r.dest_address ?? r.destAddress ?? (r.destination?.address || 'Borish manzili')
    },
    status: r.status,
    distanceKm: r.distance_km !== undefined ? Number(r.distance_km) : (r.distanceKm !== undefined ? Number(r.distanceKm) : 0),
    distance_km: r.distance_km !== undefined ? Number(r.distance_km) : (r.distanceKm !== undefined ? Number(r.distanceKm) : 0),
    estimatedFareUzs: r.estimated_fare_uzs !== undefined ? Number(r.estimated_fare_uzs) : (r.estimatedFareUzs !== undefined ? Number(r.estimatedFareUzs) : 0),
    estimated_fare_uzs: r.estimated_fare_uzs !== undefined ? Number(r.estimated_fare_uzs) : (r.estimatedFareUzs !== undefined ? Number(r.estimatedFareUzs) : 0),
    finalFareUzs: r.final_fare_uzs !== undefined ? Number(r.final_fare_uzs) : (r.finalFareUzs !== undefined ? Number(r.finalFareUzs) : (r.estimated_fare_uzs !== undefined ? Number(r.estimated_fare_uzs) : 0)),
    final_fare_uzs: r.final_fare_uzs !== undefined ? Number(r.final_fare_uzs) : (r.finalFareUzs !== undefined ? Number(r.finalFareUzs) : (r.estimated_fare_uzs !== undefined ? Number(r.estimated_fare_uzs) : 0)),
    platformCommissionUzs: r.platform_commission_uzs !== undefined ? Number(r.platform_commission_uzs) : (r.platformCommissionUzs !== undefined ? Number(r.platformCommissionUzs) : 0),
    platform_commission_uzs: r.platform_commission_uzs !== undefined ? Number(r.platform_commission_uzs) : (r.platformCommissionUzs !== undefined ? Number(r.platformCommissionUzs) : 0),
    driverEarningsUzs: r.driver_earnings_uzs !== undefined ? Number(r.driver_earnings_uzs) : (r.driverEarningsUzs !== undefined ? Number(r.driverEarningsUzs) : 0),
    driver_earnings_uzs: r.driver_earnings_uzs !== undefined ? Number(r.driver_earnings_uzs) : (r.driverEarningsUzs !== undefined ? Number(r.driverEarningsUzs) : 0),
    paymentMethod: r.payment_method ?? r.paymentMethod ?? 'cash',
    payment_method: r.payment_method ?? r.paymentMethod ?? 'cash',
    paymentStatus: r.payment_status ?? r.paymentStatus ?? 'pending',
    payment_status: r.payment_status ?? r.paymentStatus ?? 'pending',
    commissionStatus: r.commission_status ?? r.commissionStatus ?? 'pending_collection',
    commission_status: r.commission_status ?? r.commissionStatus ?? 'pending_collection',
    pricingSnapshot: r.pricing_snapshot ? (typeof r.pricing_snapshot === 'string' ? JSON.parse(r.pricing_snapshot) : r.pricing_snapshot) : r.pricingSnapshot,
    pricing_snapshot: r.pricing_snapshot,
    requestedAt: r.requested_at ?? r.requestedAt,
    requested_at: r.requested_at ?? r.requestedAt,
    assignedAt: r.assigned_at ?? r.assignedAt,
    assigned_at: r.assigned_at ?? r.assignedAt,
    arrivedAt: r.arrived_at ?? r.arrivedAt,
    arrived_at: r.arrived_at ?? r.arrivedAt,
    startedAt: r.started_at ?? r.startedAt,
    started_at: r.started_at ?? r.startedAt,
    completedAt: r.completed_at ?? r.completedAt,
    completed_at: r.completed_at ?? r.completedAt,
    cancelledAt: r.cancelled_at ?? r.cancelledAt,
    cancelled_at: r.cancelled_at ?? r.cancelledAt,
    cancelReason: r.cancel_reason ?? r.cancelReason,
    cancel_reason: r.cancel_reason ?? r.cancelReason,
    cancellationFeeUzs: r.cancellation_fee_uzs ?? r.cancellationFeeUzs,
    cancellation_fee_uzs: r.cancellation_fee_uzs ?? r.cancellationFeeUzs,
    vehicleMake: r.vehicle_make ?? r.vehicleMake,
    vehicle_make: r.vehicle_make ?? r.vehicleMake,
    vehicleModel: r.vehicle_model ?? r.vehicleModel,
    vehicle_model: r.vehicle_model ?? r.vehicleModel,
    vehicleColor: r.vehicle_color ?? r.vehicleColor,
    vehicle_color: r.vehicle_color ?? r.vehicleColor,
    vehiclePlateNumber: r.vehicle_plate_number ?? r.vehiclePlateNumber,
    vehicle_plate_number: r.vehicle_plate_number ?? r.vehiclePlateNumber,
    driverCurrentLat: r.driver_current_lat !== undefined && r.driver_current_lat !== null ? Number(r.driver_current_lat) : (r.driverCurrentLat !== undefined && r.driverCurrentLat !== null ? Number(r.driverCurrentLat) : null),
    driver_current_lat: r.driver_current_lat !== undefined && r.driver_current_lat !== null ? Number(r.driver_current_lat) : (r.driverCurrentLat !== undefined && r.driverCurrentLat !== null ? Number(r.driverCurrentLat) : null),
    driverCurrentLng: r.driver_current_lng !== undefined && r.driver_current_lng !== null ? Number(r.driver_current_lng) : (r.driverCurrentLng !== undefined && r.driverCurrentLng !== null ? Number(r.driverCurrentLng) : null),
    driver_current_lng: r.driver_current_lng !== undefined && r.driver_current_lng !== null ? Number(r.driver_current_lng) : (r.driverCurrentLng !== undefined && r.driverCurrentLng !== null ? Number(r.driverCurrentLng) : null),
    rating: r.rating,
    review: r.review
  };
}

// 1. Create Ride Request (Passenger)
const CreateRideSchema = z.object({
  pickup: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    address: z.string().min(2)
  }),
  dest: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    address: z.string().min(2)
  })
});

rideRouter.post('/', verifyAuth, requireRole('passenger'), async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const { pickup, dest } = CreateRideSchema.parse(req.body);
    const passengerId = req.user!.id;

    // Check if passenger already has an active incomplete ride
    const existingActiveRide: any = db.prepare(`
      SELECT id, status FROM rides 
      WHERE passenger_id = ? AND status IN (
        'requested', 'searching_for_driver', 'driver_assigned',
        'driver_en_route', 'driver_arrived', 'in_progress'
      )
      LIMIT 1
    `).get(passengerId);

    if (existingActiveRide) {
      res.status(400).json({
        success: false,
        error: 'ACTIVE_RIDE_EXISTS',
        message: 'Sizda allaqachon faol safar mavjud. Yangi buyurtma berishdan avval uni yakunlang yoki bekor qiling.',
        rideId: existingActiveRide.id
      });
      return;
    }

    // Geographic Coverage Verification
    const isPickupValid = pickup.lat >= 36.5 && pickup.lat <= 46.0 && pickup.lng >= 55.0 && pickup.lng <= 75.0;
    const isDestValid = dest.lat >= 36.5 && dest.lat <= 46.0 && dest.lng >= 55.0 && dest.lng <= 75.0;

    if (!isPickupValid || !isDestValid) {
      res.status(400).json({
        success: false,
        error: 'OUTSIDE_GEOGRAPHIC_BOUNDS',
        message: 'Kechirasiz, koordinatalar xizmat koʻrsatish hududi chegarasidan tashqarida.'
      });
      return;
    }

    const allAreas: any[] = db.prepare('SELECT * FROM service_areas').all();

    let pickupArea: any = null;
    for (const a of allAreas) {
      if (isPointInsideRadius(pickup.lat, pickup.lng, a.center_lat, a.center_lng, a.radius_meters)) {
        if (a.verification_status === 'verified' && a.operational_status === 'active') {
          pickupArea = a;
          break;
        }
      }
    }

    let destArea: any = null;
    for (const a of allAreas) {
      if (isPointInsideRadius(dest.lat, dest.lng, a.center_lat, a.center_lng, a.radius_meters)) {
        if (a.verification_status === 'verified' && a.operational_status === 'active') {
          destArea = a;
          break;
        }
      }
    }

    const pickupLocalityId = pickupArea ? pickupArea.id : null;
    const destLocalityId = destArea ? destArea.id : null;

    // Authoritative Distance & Pricing Calculation
    const pricingConfig: any = db.prepare(`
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

    const { distanceKm, durationMinutesEstimate, method } = await calculateRoadDistance(pickup, dest);
    const fareEstimate = computeFare(pricingConfig, distanceKm, durationMinutesEstimate, method);

    const rideId = `ride_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const passengerUser: any = db.prepare('SELECT full_name, phone FROM users WHERE id = ?').get(passengerId);

    const insertTx = db.transaction(() => {
      db.prepare(`
        INSERT INTO rides (
          id, passenger_id, passenger_name, passenger_phone,
          pickup_lat, pickup_lng, pickup_address, pickup_locality_id,
          dest_lat, dest_lng, dest_address, dest_locality_id,
          status, distance_km, estimated_fare_uzs, final_fare_uzs,
          platform_commission_uzs, driver_earnings_uzs,
          payment_method, payment_status, commission_status,
          pricing_snapshot, requested_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        rideId,
        passengerId,
        passengerUser.full_name,
        passengerUser.phone,
        pickup.lat,
        pickup.lng,
        pickup.address,
        pickupLocalityId,
        dest.lat,
        dest.lng,
        dest.address,
        destLocalityId,
        'searching_for_driver',
        distanceKm,
        fareEstimate.finalFare,
        fareEstimate.finalFare,
        fareEstimate.platformCommission,
        fareEstimate.driverEarnings,
        'cash',
        'pending',
        'pending_collection',
        JSON.stringify(pricingConfig),
        now
      );

      // Record Event
      db.prepare(`
        INSERT INTO ride_events (
          id, ride_id, from_status, to_status, actor_id, actor_role, reason, timestamp
        ) VALUES (?, ?, NULL, 'searching_for_driver', ?, 'passenger', 'Yoʻlovchi buyurtma berdi', ?)
      `).run(
        `ev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        rideId,
        passengerId,
        now
      );
    });

    insertTx();

    const createdRide = formatRide(db.prepare('SELECT * FROM rides WHERE id = ?').get(rideId));

    // Notify online drivers in real-time
    broadcastNewRideRequest(createdRide);

    res.status(201).json({
      success: true,
      message: 'Buyurtma qabul qilindi. Haydovchi qidirilmoqda...',
      ride: createdRide
    });
  } catch (err) {
    next(err);
  }
});

// 2. Get Active Ride (for Passenger or Driver)
rideRouter.get('/active', verifyAuth, (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const userId = req.user!.id;
    const role = req.user!.role;

    let ride: any = null;
    let unratedCompletedRide: any = null;

    if (role === 'passenger') {
      ride = db.prepare(`
        SELECT 
          r.*,
          v.make as vehicle_make, v.model as vehicle_model,
          v.color as vehicle_color, v.plate_number as vehicle_plate_number
        FROM rides r
        LEFT JOIN driver_profiles d ON r.driver_id = d.id
        LEFT JOIN vehicles v ON v.driver_id = d.id
        WHERE r.passenger_id = ? AND r.status IN (
          'requested', 'searching_for_driver', 'driver_assigned',
          'driver_en_route', 'driver_arrived', 'in_progress'
        )
        ORDER BY r.requested_at DESC
        LIMIT 1
      `).get(userId);

      if (!ride) {
        unratedCompletedRide = db.prepare(`
          SELECT 
            r.*,
            v.make as vehicle_make, v.model as vehicle_model,
            v.color as vehicle_color, v.plate_number as vehicle_plate_number
          FROM rides r
          LEFT JOIN driver_profiles d ON r.driver_id = d.id
          LEFT JOIN vehicles v ON v.driver_id = d.id
          WHERE r.passenger_id = ? AND r.status = 'completed' AND r.rating IS NULL
          ORDER BY r.completed_at DESC
          LIMIT 1
        `).get(userId);
      }
    } else if (role === 'driver') {
      const driver: any = db.prepare('SELECT id FROM driver_profiles WHERE user_id = ?').get(userId);
      if (driver) {
        ride = db.prepare(`
          SELECT 
            r.*,
            v.make as vehicle_make, v.model as vehicle_model,
            v.color as vehicle_color, v.plate_number as vehicle_plate_number
          FROM rides r
          LEFT JOIN driver_profiles d ON r.driver_id = d.id
          LEFT JOIN vehicles v ON v.driver_id = d.id
          WHERE r.driver_id = ? AND r.status IN (
            'driver_assigned', 'driver_en_route', 'driver_arrived', 'in_progress'
          )
          ORDER BY r.requested_at DESC
          LIMIT 1
        `).get(driver.id);
      }
    }

    res.json({
      success: true,
      hasActiveRide: Boolean(ride),
      ride: formatRide(ride),
      unratedCompletedRide: formatRide(unratedCompletedRide)
    });
  } catch (err) {
    next(err);
  }
});

// 3. Get Available Rides (for Online Approved Drivers)
rideRouter.get('/available', verifyAuth, requireRole('driver'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const driver: any = db.prepare('SELECT id, is_online, verification_status FROM driver_profiles WHERE user_id = ?').get(req.user!.id);
    if (!driver || !driver.is_online || driver.verification_status !== 'approved') {
      res.json({
        success: true,
        rides: []
      });
      return;
    }

    const availableRides = db.prepare(`
      SELECT * FROM rides
      WHERE status = 'searching_for_driver'
      ORDER BY requested_at DESC
      LIMIT 10
    `).all();

    res.json({
      success: true,
      rides: availableRides.map(formatRide)
    });
  } catch (err) {
    next(err);
  }
});

// 4. Accept Ride (Driver - Concurrency Safe Atomic Operation)
rideRouter.post('/:id/accept', verifyAuth, requireRole('driver'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const rideId = req.params.id;
    const driverUser = req.user!;

    const driverProfile: any = db.prepare(`
      SELECT d.*, u.full_name, u.phone, v.make, v.model, v.color, v.plate_number
      FROM driver_profiles d
      JOIN users u ON d.user_id = u.id
      LEFT JOIN vehicles v ON v.driver_id = d.id
      WHERE d.user_id = ?
    `).get(driverUser.id);

    if (!driverProfile) {
      res.status(404).json({ success: false, error: 'DRIVER_NOT_FOUND', message: 'Haydovchi topilmadi.' });
      return;
    }

    if (driverProfile.verification_status !== 'approved') {
      res.status(403).json({ success: false, error: 'DRIVER_NOT_APPROVED', message: 'Faqat tasdiqlangan haydovchilar buyurtma qabul qila oladi.' });
      return;
    }

    // Atomic race-condition check: Update only if status is still 'searching_for_driver'
    const now = new Date().toISOString();
    const existingRide: any = db.prepare('SELECT pickup_lat, pickup_lng FROM rides WHERE id = ?').get(rideId);
    const pickupLat = existingRide?.pickup_lat ? Number(existingRide.pickup_lat) : 40.8977;
    const pickupLng = existingRide?.pickup_lng ? Number(existingRide.pickup_lng) : 72.2449;
    // Initial driver location ~750m away from pickup
    const initDriverLat = (req.body && req.body.currentLat) ? Number(req.body.currentLat) : (pickupLat + 0.0062);
    const initDriverLng = (req.body && req.body.currentLng) ? Number(req.body.currentLng) : (pickupLng + 0.0055);

    const acceptTx = db.transaction(() => {
      const updateResult = db.prepare(`
        UPDATE rides
        SET status = 'driver_assigned',
            driver_id = ?,
            driver_name = ?,
            driver_phone = ?,
            assigned_at = ?,
            driver_current_lat = ?,
            driver_current_lng = ?
        WHERE id = ? AND status = 'searching_for_driver'
      `).run(
        driverProfile.id,
        driverProfile.full_name,
        driverProfile.phone,
        now,
        initDriverLat,
        initDriverLng,
        rideId
      );

      if (updateResult.changes === 0) {
        return false; // Concurrency conflict: another driver already claimed it!
      }

      // Log event
      db.prepare(`
        INSERT INTO ride_events (
          id, ride_id, from_status, to_status, actor_id, actor_role, reason, timestamp
        ) VALUES (?, ?, 'searching_for_driver', 'driver_assigned', ?, 'driver', 'Haydovchi buyurtmani qabul qildi', ?)
      `).run(
        `ev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        rideId,
        driverProfile.id,
        now
      );

      return true;
    });

    const success = acceptTx();

    if (!success) {
      res.status(409).json({
        success: false,
        error: 'RIDE_ALREADY_ASSIGNED',
        message: 'Kechirasiz, ushbu buyurtma boshqa haydovchi tomonidan qabul qilindi yoki bekor qilindi.'
      });
      return;
    }

    const updatedRide: any = formatRide(db.prepare(`
      SELECT 
        r.*,
        v.make as vehicle_make, v.model as vehicle_model,
        v.color as vehicle_color, v.plate_number as vehicle_plate_number
      FROM rides r
      LEFT JOIN driver_profiles d ON r.driver_id = d.id
      LEFT JOIN vehicles v ON v.driver_id = d.id
      WHERE r.id = ?
    `).get(rideId));

    // Notify passenger and subscribers via WebSocket
    broadcastRideUpdate(rideId, 'driver_assigned', updatedRide);

    const initialDistKm = parseFloat((haversineDistanceKm(initDriverLat, initDriverLng, pickupLat, pickupLng) * 1.3).toFixed(2));
    const initialEta = Math.max(1, Math.round((initialDistKm / 35) * 60));
    broadcastDriverLocation(rideId, initDriverLat, initDriverLng, now, {
      distanceKm: initialDistKm,
      etaMinutes: initialEta,
      targetLabel: 'pickup',
      status: 'driver_assigned'
    });

    res.json({
      success: true,
      message: 'Buyurtma muvaffaqiyatli qabul qilindi.',
      ride: updatedRide
    });
  } catch (err) {
    next(err);
  }
});

// 5. Driver Arrived (Driver)
rideRouter.post('/:id/arrive', verifyAuth, requireRole('driver'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const rideId = req.params.id;
    const driver: any = db.prepare('SELECT id FROM driver_profiles WHERE user_id = ?').get(req.user!.id);
    if (!driver) {
      res.status(404).json({ success: false, error: 'DRIVER_NOT_FOUND', message: 'Haydovchi topilmadi.' });
      return;
    }

    const now = new Date().toISOString();

    const arriveTx = db.transaction(() => {
      const updateResult = db.prepare(`
        UPDATE rides
        SET status = 'driver_arrived',
            arrived_at = ?,
            driver_current_lat = pickup_lat,
            driver_current_lng = pickup_lng
        WHERE id = ? AND driver_id = ? AND status IN ('driver_assigned', 'driver_en_route')
      `).run(now, rideId, driver.id);

      if (updateResult.changes === 0) {
        return false;
      }

      db.prepare(`
        INSERT INTO ride_events (
          id, ride_id, from_status, to_status, actor_id, actor_role, reason, timestamp
        ) VALUES (?, ?, 'driver_assigned', 'driver_arrived', ?, 'driver', 'Haydovchi manzilga yetib keldi', ?)
      `).run(
        `ev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        rideId,
        driver.id,
        now
      );

      return true;
    });

    const success = arriveTx();
    if (!success) {
      res.status(400).json({ success: false, error: 'INVALID_TRANSITION', message: 'Safar holatini oʻzgartirib boʻlmadi.' });
      return;
    }

    const updatedRide = formatRide(db.prepare('SELECT * FROM rides WHERE id = ?').get(rideId));
    broadcastRideUpdate(rideId, 'driver_arrived', updatedRide);

    broadcastDriverLocation(rideId, updatedRide.pickupLat, updatedRide.pickupLng, now, {
      distanceKm: 0,
      etaMinutes: 0,
      targetLabel: 'pickup',
      status: 'driver_arrived'
    });

    res.json({
      success: true,
      message: 'Yetib kelganingiz qayd etildi. Yoʻlovchiga xabar berildi.',
      ride: updatedRide
    });
  } catch (err) {
    next(err);
  }
});

// 6. Start Ride (Driver)
rideRouter.post('/:id/start', verifyAuth, requireRole('driver'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const rideId = req.params.id;
    const driver: any = db.prepare('SELECT id FROM driver_profiles WHERE user_id = ?').get(req.user!.id);
    if (!driver) {
      res.status(404).json({ success: false, error: 'DRIVER_NOT_FOUND', message: 'Haydovchi topilmadi.' });
      return;
    }

    const now = new Date().toISOString();

    const startTx = db.transaction(() => {
      const updateResult = db.prepare(`
        UPDATE rides
        SET status = 'in_progress', started_at = ?
        WHERE id = ? AND driver_id = ? AND status = 'driver_arrived'
      `).run(now, rideId, driver.id);

      if (updateResult.changes === 0) {
        return false;
      }

      db.prepare(`
        INSERT INTO ride_events (
          id, ride_id, from_status, to_status, actor_id, actor_role, reason, timestamp
        ) VALUES (?, ?, 'driver_arrived', 'in_progress', ?, 'driver', 'Safar boshlandi', ?)
      `).run(
        `ev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        rideId,
        driver.id,
        now
      );

      return true;
    });

    const success = startTx();
    if (!success) {
      res.status(400).json({ success: false, error: 'INVALID_TRANSITION', message: 'Safar holatini boshlab boʻlmadi.' });
      return;
    }

    const updatedRide = formatRide(db.prepare('SELECT * FROM rides WHERE id = ?').get(rideId));
    broadcastRideUpdate(rideId, 'in_progress', updatedRide);

    const destDistKm = updatedRide.distanceKm || 3;
    const destEta = Math.max(1, Math.round((destDistKm / 35) * 60));
    broadcastDriverLocation(rideId, updatedRide.pickupLat, updatedRide.pickupLng, now, {
      distanceKm: destDistKm,
      etaMinutes: destEta,
      targetLabel: 'destination',
      status: 'in_progress'
    });

    res.json({
      success: true,
      message: 'Safar boshlandi. Yaxshi yoʻl!',
      ride: updatedRide
    });
  } catch (err) {
    next(err);
  }
});

// 6b. Update Driver Real-time Location (Driver GPS Stream)
const UpdateLocationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180)
});

rideRouter.post('/:id/location', verifyAuth, requireRole('driver'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const rideId = req.params.id;
    const { lat, lng } = UpdateLocationSchema.parse(req.body);
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE rides
      SET driver_current_lat = ?, driver_current_lng = ?
      WHERE id = ?
    `).run(lat, lng, rideId);

    const ride: any = db.prepare('SELECT * FROM rides WHERE id = ?').get(rideId);
    if (!ride) {
      res.status(404).json({ success: false, error: 'RIDE_NOT_FOUND' });
      return;
    }

    let targetLat = Number(ride.pickup_lat);
    let targetLng = Number(ride.pickup_lng);
    let targetLabel = 'pickup';

    if (ride.status === 'in_progress') {
      targetLat = Number(ride.dest_lat);
      targetLng = Number(ride.dest_lng);
      targetLabel = 'destination';
    }

    let distanceKm = 0;
    let etaMinutes = 1;
    if (targetLat && targetLng) {
      distanceKm = parseFloat((haversineDistanceKm(lat, lng, targetLat, targetLng) * 1.3).toFixed(2));
      etaMinutes = Math.max(1, Math.round((distanceKm / 35) * 60));
    }

    broadcastDriverLocation(rideId, lat, lng, now, {
      distanceKm,
      etaMinutes,
      targetLabel,
      status: ride.status
    });

    res.json({
      success: true,
      lat,
      lng,
      distanceKm,
      etaMinutes
    });
  } catch (err) {
    next(err);
  }
});

// 7. Complete Ride (Driver - Cash Payment Recording & Financial Ledger Creation)
rideRouter.post('/:id/complete', verifyAuth, requireRole('driver'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const rideId = req.params.id;
    const driver: any = db.prepare('SELECT id FROM driver_profiles WHERE user_id = ?').get(req.user!.id);
    if (!driver) {
      res.status(404).json({ success: false, error: 'DRIVER_NOT_FOUND', message: 'Haydovchi topilmadi.' });
      return;
    }

    const existingRide: any = db.prepare('SELECT * FROM rides WHERE id = ? AND driver_id = ?').get(rideId, driver.id);
    if (!existingRide) {
      res.status(404).json({ success: false, error: 'RIDE_NOT_FOUND', message: 'Safar topilmadi.' });
      return;
    }

    if (existingRide.status !== 'in_progress') {
      res.status(400).json({
        success: false,
        error: 'INVALID_TRANSITION',
        message: 'Faqat davom etayotgan (in_progress) safarni yakunlash mumkin.'
      });
      return;
    }

    const now = new Date().toISOString();
    const finalFare = existingRide.estimated_fare_uzs;
    const commission = existingRide.platform_commission_uzs;
    const driverEarnings = existingRide.driver_earnings_uzs;

    const completeTx = db.transaction(() => {
      // 1. Update Ride Record
      db.prepare(`
        UPDATE rides
        SET status = 'completed',
            final_fare_uzs = ?,
            payment_status = 'collected_by_driver',
            completed_at = ?
        WHERE id = ? AND status = 'in_progress'
      `).run(finalFare, now, rideId);

      // 2. Insert into Financial Ledger (Atomic double-entry audit record)
      db.prepare(`
        INSERT OR IGNORE INTO financial_ledger (
          id, ride_id, driver_id, passenger_id, total_fare_uzs,
          cash_collected_by_driver_uzs, driver_earnings_uzs,
          platform_commission_uzs, commission_collected_uzs,
          commission_status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 'pending_collection', ?)
      `).run(
        `led_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        rideId,
        driver.id,
        existingRide.passenger_id,
        finalFare,
        finalFare,
        driverEarnings,
        commission,
        now
      );

      // 3. Update Driver Accumulated Totals
      db.prepare(`
        UPDATE driver_profiles
        SET total_trips = total_trips + 1,
            total_earnings = total_earnings + ?,
            unpaid_commission = unpaid_commission + ?,
            updated_at = ?
        WHERE id = ?
      `).run(driverEarnings, commission, now, driver.id);

      // 4. Log Event
      db.prepare(`
        INSERT INTO ride_events (
          id, ride_id, from_status, to_status, actor_id, actor_role, reason, timestamp
        ) VALUES (?, ?, 'in_progress', 'completed', ?, 'driver', 'Safar yakunlandi, naqd pul qabul qilindi', ?)
      `).run(
        `ev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        rideId,
        driver.id,
        now
      );
    });

    completeTx();

    const updatedRide = formatRide(db.prepare('SELECT * FROM rides WHERE id = ?').get(rideId));
    broadcastRideUpdate(rideId, 'completed', updatedRide);

    res.json({
      success: true,
      message: `Safar muvaffaqiyatli yakunlandi. Jami naqd toʻlov: ${finalFare.toLocaleString()} soʻm.`,
      ride: updatedRide
    });
  } catch (err) {
    next(err);
  }
});

// 8. Cancel Ride (Passenger or Driver)
const CancelRideSchema = z.object({
  reason: z.string().min(2, 'Bekor qilish sababi kiritilishi lozim')
});

rideRouter.post('/:id/cancel', verifyAuth, (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const rideId = req.params.id;
    const { reason } = CancelRideSchema.parse(req.body);
    const user = req.user!;

    const existingRide: any = db.prepare('SELECT * FROM rides WHERE id = ?').get(rideId);
    if (!existingRide) {
      res.status(404).json({ success: false, error: 'RIDE_NOT_FOUND', message: 'Safar topilmadi.' });
      return;
    }

    if (['completed', 'cancelled_by_passenger', 'cancelled_by_driver'].includes(existingRide.status)) {
      res.status(400).json({ success: false, error: 'ALREADY_TERMINAL', message: 'Ushbu safar allaqachon yakunlangan yoki bekor qilingan.' });
      return;
    }

    const now = new Date().toISOString();
    let newStatus: RideStatus = 'cancelled_by_passenger';

    if (user.role === 'passenger') {
      if (existingRide.passenger_id !== user.id) {
        res.status(403).json({ success: false, error: 'FORBIDDEN', message: 'Boshqa yoʻlovchining safarini bekor qila olmaysiz.' });
        return;
      }
      newStatus = 'cancelled_by_passenger';
    } else if (user.role === 'driver') {
      const driver: any = db.prepare('SELECT id FROM driver_profiles WHERE user_id = ?').get(user.id);
      if (!driver || existingRide.driver_id !== driver.id) {
        res.status(403).json({ success: false, error: 'FORBIDDEN', message: 'Siz ushbu safarga biriktirilmagansiz.' });
        return;
      }
      newStatus = 'cancelled_by_driver';
    }

    const cancelTx = db.transaction(() => {
      db.prepare(`
        UPDATE rides
        SET status = ?, cancellation_reason = ?, cancelled_by = ?, cancelled_at = ?
        WHERE id = ?
      `).run(newStatus, reason, user.id, now, rideId);

      db.prepare(`
        INSERT INTO ride_events (
          id, ride_id, from_status, to_status, actor_id, actor_role, reason, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `ev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        rideId,
        existingRide.status,
        newStatus,
        user.id,
        user.role,
        reason,
        now
      );
    });

    cancelTx();

    const updatedRide = formatRide(db.prepare('SELECT * FROM rides WHERE id = ?').get(rideId));
    broadcastRideUpdate(rideId, newStatus, updatedRide);

    res.json({
      success: true,
      message: 'Safar bekor qilindi.',
      ride: updatedRide
    });
  } catch (err) {
    next(err);
  }
});

// 9. Rate Completed Ride (Passenger)
const RateRideSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().optional()
});

rideRouter.post('/:id/rate', verifyAuth, requireRole('passenger'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const rideId = req.params.id;
    const { rating, comment } = RateRideSchema.parse(req.body);
    const passengerId = req.user!.id;

    const ride: any = db.prepare('SELECT * FROM rides WHERE id = ?').get(rideId);
    if (!ride) {
      res.status(404).json({ success: false, error: 'RIDE_NOT_FOUND', message: 'Safar topilmadi.' });
      return;
    }

    if (ride.passenger_id !== passengerId) {
      res.status(403).json({ success: false, error: 'FORBIDDEN', message: 'Faqat oʻz safaringizga baho bera olasiz.' });
      return;
    }

    if (ride.status !== 'completed') {
      res.status(400).json({ success: false, error: 'RIDE_NOT_COMPLETED', message: 'Faqat yakunlangan safarga baho berish mumkin.' });
      return;
    }

    if (ride.rating !== null && ride.rating !== undefined) {
      res.status(400).json({ success: false, error: 'ALREADY_RATED', message: 'Siz ushbu safarga allaqachon baho bergansiz.' });
      return;
    }

    const rateTx = db.transaction(() => {
      db.prepare(`
        UPDATE rides
        SET rating = ?, rating_comment = ?
        WHERE id = ?
      `).run(rating, comment || null, rideId);

      // Recalculate Driver Average Rating
      if (ride.driver_id) {
        const stats: any = db.prepare(`
          SELECT AVG(rating) as avgRating
          FROM rides
          WHERE driver_id = ? AND rating IS NOT NULL
        `).get(ride.driver_id);

        if (stats && stats.avgRating) {
          const newAvg = parseFloat(stats.avgRating.toFixed(2));
          db.prepare('UPDATE driver_profiles SET rating_average = ? WHERE id = ?').run(newAvg, ride.driver_id);
        }
      }
    });

    rateTx();

    res.json({
      success: true,
      message: 'Fikr va bahoyingiz uchun rahmat!'
    });
  } catch (err) {
    next(err);
  }
});

// 10. Ride History (Passenger or Driver)
rideRouter.get('/history', verifyAuth, (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const user = req.user!;
    let query = '';
    const params: any[] = [];

    if (user.role === 'passenger') {
      query = `
        SELECT 
          r.*,
          v.make as vehicle_make, v.model as vehicle_model,
          v.color as vehicle_color, v.plate_number as vehicle_plate_number
        FROM rides r
        LEFT JOIN driver_profiles d ON r.driver_id = d.id
        LEFT JOIN vehicles v ON v.driver_id = d.id
        WHERE r.passenger_id = ?
        ORDER BY r.requested_at DESC
        LIMIT 50
      `;
      params.push(user.id);
    } else if (user.role === 'driver') {
      const driver: any = db.prepare('SELECT id FROM driver_profiles WHERE user_id = ?').get(user.id);
      if (!driver) {
        res.json({ success: true, history: [] });
        return;
      }
      query = `
        SELECT 
          r.*,
          v.make as vehicle_make, v.model as vehicle_model,
          v.color as vehicle_color, v.plate_number as vehicle_plate_number
        FROM rides r
        LEFT JOIN driver_profiles d ON r.driver_id = d.id
        LEFT JOIN vehicles v ON v.driver_id = d.id
        WHERE r.driver_id = ?
        ORDER BY r.requested_at DESC
        LIMIT 50
      `;
      params.push(driver.id);
    } else {
      res.json({ success: true, history: [] });
      return;
    }

    const history = db.prepare(query).all(...params);

    res.json({
      success: true,
      history: history.map(formatRide)
    });
  } catch (err) {
    next(err);
  }
});

// 11. Admin: Search & Filter All Rides
rideRouter.get('/', verifyAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const status = req.query.status as string;
    const date = req.query.date as string;

    let query = `
      SELECT 
        r.*,
        v.make as vehicle_make, v.model as vehicle_model,
        v.plate_number as vehicle_plate_number
      FROM rides r
      LEFT JOIN driver_profiles d ON r.driver_id = d.id
      LEFT JOIN vehicles v ON v.driver_id = d.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (status && status !== 'all') {
      query += ' AND r.status = ?';
      params.push(status);
    }

    if (date) {
      query += ' AND date(r.requested_at) = date(?)';
      params.push(date);
    }

    query += ' ORDER BY r.requested_at DESC LIMIT 100';

    const rides = db.prepare(query).all(...params);

    res.json({
      success: true,
      rides: rides.map(formatRide)
    });
  } catch (err) {
    next(err);
  }
});
