import { Router, Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/index.js';
import { verifyAuth, requireRole, AuthenticatedRequest } from '../../middleware/auth.js';

export const adminRouter = Router();

// 1. Marketplace Operational Analytics & Metrics
adminRouter.get('/metrics', verifyAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const userCounts: any = db.prepare(`
      SELECT 
        COUNT(CASE WHEN role = 'passenger' THEN 1 END) as registeredPassengers,
        COUNT(CASE WHEN role = 'driver' THEN 1 END) as registeredDrivers
      FROM users
    `).get();

    const driverCounts: any = db.prepare(`
      SELECT 
        COUNT(CASE WHEN verification_status = 'submitted' THEN 1 END) as pendingApplications,
        COUNT(CASE WHEN verification_status = 'approved' THEN 1 END) as approvedDrivers,
        COUNT(CASE WHEN verification_status = 'approved' AND is_online = 1 THEN 1 END) as activeOnlineDrivers
      FROM driver_profiles
    `).get();

    const rideCounts: any = db.prepare(`
      SELECT 
        COUNT(CASE WHEN status IN ('searching_for_driver', 'driver_assigned', 'driver_en_route', 'driver_arrived', 'in_progress') THEN 1 END) as activeRides,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completedRides,
        COUNT(CASE WHEN status LIKE 'cancelled%' THEN 1 END) as cancelledRides
      FROM rides
    `).get();

    const financialTotals: any = db.prepare(`
      SELECT 
        COALESCE(SUM(total_fare_uzs), 0) as totalCashFareUzs,
        COALESCE(SUM(driver_earnings_uzs), 0) as totalDriverEarningsUzs,
        COALESCE(SUM(platform_commission_uzs), 0) as totalCalculatedCommissionUzs,
        COALESCE(SUM(commission_collected_uzs), 0) as totalCollectedCommissionUzs,
        COALESCE(SUM(CASE WHEN commission_status = 'pending_collection' THEN platform_commission_uzs ELSE 0 END), 0) as outstandingCommissionUzs
      FROM financial_ledger
    `).get();

    const ticketCounts: any = db.prepare(`
      SELECT COUNT(*) as openSupportTickets
      FROM support_tickets
      WHERE status IN ('open', 'in_investigation')
    `).get();

    // Service Area Counts
    const areaCounts: any = db.prepare(`
      SELECT 
        COUNT(*) as totalAreas,
        COUNT(CASE WHEN operational_status = 'active' THEN 1 END) as activeAreas,
        COUNT(CASE WHEN verification_status = 'pending_verification' THEN 1 END) as pendingVerificationAreas
      FROM service_areas
    `).get();

    res.json({
      success: true,
      metrics: {
        passengers: {
          registered: userCounts.registeredPassengers
        },
        drivers: {
          registered: userCounts.registeredDrivers,
          pending: driverCounts.pendingApplications,
          approved: driverCounts.approvedDrivers,
          online: driverCounts.activeOnlineDrivers
        },
        rides: {
          active: rideCounts.activeRides,
          completed: rideCounts.completedRides,
          cancelled: rideCounts.cancelledRides
        },
        finances: {
          totalCashFareUzs: financialTotals.totalCashFareUzs,
          driverEarningsUzs: financialTotals.totalDriverEarningsUzs,
          calculatedCommissionUzs: financialTotals.totalCalculatedCommissionUzs,
          collectedCommissionUzs: financialTotals.totalCollectedCommissionUzs,
          outstandingCommissionUzs: financialTotals.outstandingCommissionUzs
        },
        support: {
          openTickets: ticketCounts.openSupportTickets
        },
        serviceAreas: {
          total: areaCounts.totalAreas,
          active: areaCounts.activeAreas,
          pendingVerification: areaCounts.pendingVerificationAreas
        }
      }
    });
  } catch (err) {
    next(err);
  }
});

// 2. Audit Logs
adminRouter.get('/audit-logs', verifyAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const logs = db.prepare(`
      SELECT * FROM admin_audit_logs
      ORDER BY timestamp DESC
      LIMIT 100
    `).all();

    res.json({
      success: true,
      auditLogs: logs
    });
  } catch (err) {
    next(err);
  }
});

// 3. List Passengers
adminRouter.get('/passengers', verifyAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const passengers = db.prepare(`
      SELECT 
        u.id, u.phone, u.full_name as fullName, u.language, u.is_active as isActive, u.created_at as createdAt,
        p.emergency_contact as emergencyContact, p.default_pickup_address as defaultPickupAddress,
        (SELECT COUNT(*) FROM rides WHERE passenger_id = u.id) as totalRides,
        (SELECT COUNT(*) FROM rides WHERE passenger_id = u.id AND status = 'completed') as completedRides
      FROM users u
      LEFT JOIN passenger_profiles p ON p.user_id = u.id
      WHERE u.role = 'passenger'
      ORDER BY u.created_at DESC
    `).all().map((p: any) => ({
      ...p,
      isActive: Boolean(p.isActive)
    }));

    res.json({
      success: true,
      passengers
    });
  } catch (err) {
    next(err);
  }
});

// 4. Suspend / Activate User Account
const UpdateUserStatusSchema = z.object({
  isActive: z.boolean(),
  reason: z.string().optional()
});

adminRouter.patch('/users/:id/status', verifyAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const userId = req.params.id;
    const { isActive, reason } = UpdateUserStatusSchema.parse(req.body);

    const targetUser: any = db.prepare('SELECT id, phone, role, is_active FROM users WHERE id = ?').get(userId);
    if (!targetUser) {
      res.status(404).json({ success: false, error: 'NOT_FOUND', message: 'Foydalanuvchi topilmadi.' });
      return;
    }

    if (targetUser.role === 'admin') {
      res.status(403).json({ success: false, error: 'CANNOT_MODIFY_ADMIN', message: 'Bosh maʼmur hisobini toʻxtatib boʻlmaydi.' });
      return;
    }

    const now = new Date().toISOString();

    const updateTx = db.transaction(() => {
      db.prepare('UPDATE users SET is_active = ?, updated_at = ? WHERE id = ?').run(isActive ? 1 : 0, now, userId);

      // If driver, set offline if suspended
      if (targetUser.role === 'driver' && !isActive) {
        db.prepare('UPDATE driver_profiles SET is_online = 0, updated_at = ? WHERE user_id = ?').run(now, userId);
      }

      db.prepare(`
        INSERT INTO admin_audit_logs (
          id, admin_id, admin_email, action, entity_type, entity_id,
          old_value, new_value, reason, timestamp
        ) VALUES (?, ?, ?, 'USER_STATUS_CHANGE', 'user', ?, ?, ?, ?, ?)
      `).run(
        `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        req.user!.id,
        req.user!.phone,
        userId,
        String(targetUser.is_active),
        String(isActive ? 1 : 0),
        reason || `Foydalanuvchi holati ${isActive ? 'faollashtirildi' : 'toʻxtatildi'}`,
        now
      );
    });

    updateTx();

    res.json({
      success: true,
      message: `Foydalanuvchi muvaffaqiyatli ${isActive ? 'faollashtirildi' : 'toʻxtatildi'}.`
    });
  } catch (err) {
    next(err);
  }
});
