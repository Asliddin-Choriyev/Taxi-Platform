import { Router, Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/index.js';
import { verifyAuth, requireRole, AuthenticatedRequest } from '../../middleware/auth.js';
import { broadcastDriverLocation } from '../../realtime/socket.js';

export const driverRouter = Router();

// 1. Get Driver Own Profile
driverRouter.get('/me', verifyAuth, requireRole('driver'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const driver: any = db.prepare(`
      SELECT 
        d.id, d.user_id as userId, d.license_number as licenseNumber,
        d.verification_status as verificationStatus, d.rejection_reason as rejectionReason,
        d.is_online as isOnline, d.current_lat as currentLat, d.current_lng as currentLng,
        d.last_location_update as lastLocationUpdate, d.service_area_id as serviceAreaId,
        d.rating_average as ratingAverage, d.total_trips as totalTrips,
        d.total_earnings as totalEarnings, d.unpaid_commission as unpaidCommission,
        u.full_name as fullName, u.phone, u.language,
        v.make as vehicleMake, v.model as vehicleModel, v.color as vehicleColor,
        v.plate_number as vehiclePlateNumber, v.year as vehicleYear
      FROM driver_profiles d
      JOIN users u ON d.user_id = u.id
      LEFT JOIN vehicles v ON v.driver_id = d.id
      WHERE d.user_id = ?
    `).get(req.user!.id);

    if (!driver) {
      res.status(404).json({ success: false, error: 'DRIVER_NOT_FOUND', message: 'Haydovchi profili topilmadi.' });
      return;
    }

    res.json({
      success: true,
      driver: {
        ...driver,
        isOnline: Boolean(driver.isOnline),
        vehicle: {
          make: driver.vehicleMake,
          model: driver.vehicleModel,
          color: driver.vehicleColor,
          plateNumber: driver.vehiclePlateNumber,
          year: driver.vehicleYear
        }
      }
    });
  } catch (err) {
    next(err);
  }
});

// 2. Toggle Online/Offline Status
const ToggleOnlineSchema = z.object({
  isOnline: z.boolean()
});

driverRouter.put('/status', verifyAuth, requireRole('driver'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const { isOnline } = ToggleOnlineSchema.parse(req.body);

    const driver: any = db.prepare('SELECT id, verification_status FROM driver_profiles WHERE user_id = ?').get(req.user!.id);
    if (!driver) {
      res.status(404).json({ success: false, error: 'DRIVER_NOT_FOUND', message: 'Haydovchi topilmadi.' });
      return;
    }

    // Security Guard: Only approved drivers can go online!
    if (isOnline && driver.verification_status !== 'approved') {
      res.status(403).json({
        success: false,
        error: 'DRIVER_NOT_APPROVED',
        verificationStatus: driver.verification_status,
        message: 'Onlayn rejimga oʻtish taqiqlangan: Haydovchi arizasi maʼmuriyat tomonidan tasdiqlanmagan.'
      });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE driver_profiles
      SET is_online = ?, updated_at = ?
      WHERE id = ?
    `).run(isOnline ? 1 : 0, now, driver.id);

    res.json({
      success: true,
      isOnline,
      message: isOnline ? 'Siz onlayn rejimga oʻtdingiz. Buyurtmalar qabul qilinadi.' : 'Siz oflayn rejimdasiz.'
    });
  } catch (err) {
    next(err);
  }
});

// 3. Update Driver Location (GPS)
const LocationUpdateSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180)
});

driverRouter.put('/location', verifyAuth, requireRole('driver'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const { lat, lng } = LocationUpdateSchema.parse(req.body);
    const now = new Date().toISOString();

    const driver: any = db.prepare('SELECT id, is_online, verification_status FROM driver_profiles WHERE user_id = ?').get(req.user!.id);
    if (!driver) {
      res.status(404).json({ success: false, error: 'DRIVER_NOT_FOUND', message: 'Haydovchi topilmadi.' });
      return;
    }

    db.prepare(`
      UPDATE driver_profiles
      SET current_lat = ?, current_lng = ?, last_location_update = ?, updated_at = ?
      WHERE id = ?
    `).run(lat, lng, now, now, driver.id);

    // If driver has an active ride, update ride record and notify passenger in real-time
    const activeRide: any = db.prepare(`
      SELECT id FROM rides 
      WHERE driver_id = ? AND status IN ('driver_assigned', 'driver_en_route', 'driver_arrived', 'in_progress')
      LIMIT 1
    `).get(driver.id);

    if (activeRide) {
      db.prepare(`
        UPDATE rides
        SET driver_current_lat = ?, driver_current_lng = ?
        WHERE id = ?
      `).run(lat, lng, activeRide.id);

      broadcastDriverLocation(activeRide.id, lat, lng, now);
    }

    res.json({
      success: true,
      updatedAt: now
    });
  } catch (err) {
    next(err);
  }
});

// 4. Update Vehicle Profile
const UpdateVehicleSchema = z.object({
  make: z.string().min(2),
  model: z.string().min(2),
  color: z.string().min(2),
  plateNumber: z.string().min(5),
  year: z.number().int().min(1990).max(2030).optional()
});

driverRouter.put('/vehicle', verifyAuth, requireRole('driver'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const data = UpdateVehicleSchema.parse(req.body);
    const driver: any = db.prepare('SELECT id FROM driver_profiles WHERE user_id = ?').get(req.user!.id);
    if (!driver) {
      res.status(404).json({ success: false, error: 'DRIVER_NOT_FOUND', message: 'Haydovchi topilmadi.' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE vehicles
      SET make = ?, model = ?, color = ?, plate_number = ?, year = ?
      WHERE driver_id = ?
    `).run(data.make, data.model, data.color, data.plateNumber.toUpperCase(), data.year || null, driver.id);

    res.json({
      success: true,
      message: 'Avtomobil maʼlumotlari yangilandi.'
    });
  } catch (err) {
    next(err);
  }
});

// 5. Admin: List All Drivers with Status Filters
driverRouter.get('/', verifyAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const status = req.query.status as string;

    let query = `
      SELECT 
        d.id, d.user_id as userId, d.license_number as licenseNumber,
        d.verification_status as verificationStatus, d.rejection_reason as rejectionReason,
        d.is_online as isOnline, d.current_lat as currentLat, d.current_lng as currentLng,
        d.last_location_update as lastLocationUpdate, d.service_area_id as serviceAreaId,
        d.rating_average as ratingAverage, d.total_trips as totalTrips,
        d.total_earnings as totalEarnings, d.unpaid_commission as unpaidCommission,
        d.created_at as createdAt,
        u.full_name as fullName, u.phone, u.is_active as isActive,
        v.make as vehicleMake, v.model as vehicleModel, v.color as vehicleColor,
        v.plate_number as vehiclePlateNumber, v.year as vehicleYear
      FROM driver_profiles d
      JOIN users u ON d.user_id = u.id
      LEFT JOIN vehicles v ON v.driver_id = d.id
    `;

    const params: any[] = [];
    if (status && status !== 'all') {
      query += ' WHERE d.verification_status = ?';
      params.push(status);
    }

    query += ' ORDER BY d.created_at DESC';

    const drivers = db.prepare(query).all(...params).map((d: any) => ({
      ...d,
      isOnline: Boolean(d.isOnline),
      isActive: Boolean(d.isActive),
      vehicle: {
        make: d.vehicleMake,
        model: d.vehicleModel,
        color: d.vehicleColor,
        plateNumber: d.vehiclePlateNumber,
        year: d.vehicleYear
      }
    }));

    res.json({
      success: true,
      drivers
    });
  } catch (err) {
    next(err);
  }
});

// 6. Admin: Update Driver Verification Status (Approve, Reject, Suspend, Reinstate)
const VerificationActionSchema = z.object({
  status: z.enum(['under_review', 'approved', 'rejected', 'suspended']),
  rejectionReason: z.string().optional()
});

driverRouter.patch('/:id/verification', verifyAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const driverId = req.params.id;
    const { status, rejectionReason } = VerificationActionSchema.parse(req.body);

    const driver: any = db.prepare('SELECT * FROM driver_profiles WHERE id = ?').get(driverId);
    if (!driver) {
      res.status(404).json({ success: false, error: 'DRIVER_NOT_FOUND', message: 'Haydovchi topilmadi.' });
      return;
    }

    if (status === 'rejected' && (!rejectionReason || rejectionReason.trim().length === 0)) {
      res.status(400).json({
        success: false,
        error: 'REJECTION_REASON_REQUIRED',
        message: 'Arizani rad etishda sabab koʻrsatilishi shart.'
      });
      return;
    }

    const now = new Date().toISOString();

    const updateTx = db.transaction(() => {
      // If suspending or rejecting, force offline
      const shouldForceOffline = status !== 'approved';

      db.prepare(`
        UPDATE driver_profiles
        SET verification_status = ?,
            rejection_reason = ?,
            is_online = CASE WHEN ? = 1 THEN 0 ELSE is_online END,
            updated_at = ?
        WHERE id = ?
      `).run(status, rejectionReason || null, shouldForceOffline ? 1 : 0, now, driverId);

      // Audit Log
      db.prepare(`
        INSERT INTO admin_audit_logs (
          id, admin_id, admin_email, action, entity_type, entity_id,
          old_value, new_value, reason, timestamp
        ) VALUES (?, ?, ?, 'DRIVER_VERIFICATION_CHANGE', 'driver', ?, ?, ?, ?, ?)
      `).run(
        `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        req.user!.id,
        req.user!.phone,
        driverId,
        driver.verification_status,
        status,
        rejectionReason || `Haydovchi maqomi '${status}' ga oʻzgartirildi`,
        now
      );
    });

    updateTx();

    const updated = db.prepare('SELECT * FROM driver_profiles WHERE id = ?').get(driverId);

    res.json({
      success: true,
      message: `Haydovchi holati muvaffaqiyatli '${status}' ga oʻzgartirildi.`,
      driver: updated
    });
  } catch (err) {
    next(err);
  }
});
