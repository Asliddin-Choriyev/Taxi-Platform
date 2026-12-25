import { Router, Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/index.js';
import { verifyAuth, requireRole, AuthenticatedRequest } from '../../middleware/auth.js';

export const financeRouter = Router();

// 1. Driver Earnings & Commission Summary (Driver)
financeRouter.get('/driver-summary', verifyAuth, requireRole('driver'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const driver: any = db.prepare('SELECT id, total_trips, total_earnings, unpaid_commission FROM driver_profiles WHERE user_id = ?').get(req.user!.id);
    if (!driver) {
      res.status(404).json({ success: false, error: 'DRIVER_NOT_FOUND', message: 'Haydovchi topilmadi.' });
      return;
    }

    // Today's stats
    const todayStats: any = db.prepare(`
      SELECT 
        COUNT(*) as tripsToday,
        COALESCE(SUM(total_fare_uzs), 0) as cashToday,
        COALESCE(SUM(driver_earnings_uzs), 0) as earningsToday,
        COALESCE(SUM(platform_commission_uzs), 0) as commissionToday
      FROM financial_ledger
      WHERE driver_id = ? AND date(created_at) = date('now')
    `).get(driver.id);

    // Recent 20 Ledger records
    const recentLedger = db.prepare(`
      SELECT 
        l.*,
        r.pickup_address, r.dest_address, r.requested_at
      FROM financial_ledger l
      JOIN rides r ON l.ride_id = r.id
      WHERE l.driver_id = ?
      ORDER BY l.created_at DESC
      LIMIT 20
    `).all(driver.id);

    res.json({
      success: true,
      summary: {
        totalTrips: driver.total_trips,
        totalEarningsUzs: driver.total_earnings,
        unpaidCommissionUzs: driver.unpaid_commission,
        today: {
          trips: todayStats.tripsToday,
          cashCollectedUzs: todayStats.cashToday,
          driverEarningsUzs: todayStats.earningsToday,
          commissionUzs: todayStats.commissionToday
        }
      },
      recentTransactions: recentLedger
    });
  } catch (err) {
    next(err);
  }
});

// 2. Admin: Full Financial Ledger
financeRouter.get('/ledger', verifyAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const status = req.query.status as string;
    const driverId = req.query.driverId as string;

    let query = `
      SELECT 
        l.*,
        u_drv.full_name as driver_name, u_drv.phone as driver_phone,
        u_pax.full_name as passenger_name, u_pax.phone as passenger_phone,
        r.pickup_address, r.dest_address, r.distance_km
      FROM financial_ledger l
      JOIN driver_profiles d ON l.driver_id = d.id
      JOIN users u_drv ON d.user_id = u_drv.id
      JOIN users u_pax ON l.passenger_id = u_pax.id
      JOIN rides r ON l.ride_id = r.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (status && status !== 'all') {
      query += ' AND l.commission_status = ?';
      params.push(status);
    }

    if (driverId) {
      query += ' AND l.driver_id = ?';
      params.push(driverId);
    }

    query += ' ORDER BY l.created_at DESC LIMIT 100';

    const ledger = db.prepare(query).all(...params);

    // Aggregates
    const totals: any = db.prepare(`
      SELECT 
        COALESCE(SUM(total_fare_uzs), 0) as totalCashFare,
        COALESCE(SUM(driver_earnings_uzs), 0) as totalDriverEarnings,
        COALESCE(SUM(platform_commission_uzs), 0) as totalCalculatedCommission,
        COALESCE(SUM(commission_collected_uzs), 0) as totalCollectedCommission,
        COALESCE(SUM(CASE WHEN commission_status = 'pending_collection' THEN platform_commission_uzs ELSE 0 END), 0) as outstandingCommission
      FROM financial_ledger
    `).get();

    res.json({
      success: true,
      totals,
      ledger
    });
  } catch (err) {
    next(err);
  }
});

// 3. Admin: Reconcile Commission (Mark Collected or Waived)
const ReconcileSchema = z.object({
  status: z.enum(['collected', 'waived']),
  amountCollectedUzs: z.number().nonnegative().optional(),
  reason: z.string().optional()
});

financeRouter.post('/reconcile/:ledgerId', verifyAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const ledgerId = req.params.ledgerId;
    const { status, amountCollectedUzs, reason } = ReconcileSchema.parse(req.body);

    const entry: any = db.prepare('SELECT * FROM financial_ledger WHERE id = ?').get(ledgerId);
    if (!entry) {
      res.status(404).json({ success: false, error: 'NOT_FOUND', message: 'Moliya yozuvi topilmadi.' });
      return;
    }

    const now = new Date().toISOString();
    const collectedAmount = status === 'collected' ? (amountCollectedUzs ?? entry.platform_commission_uzs) : 0;

    const reconcileTx = db.transaction(() => {
      db.prepare(`
        UPDATE financial_ledger
        SET commission_status = ?,
            commission_collected_uzs = ?,
            reconciled_at = ?,
            reconciled_by = ?
        WHERE id = ?
      `).run(status, collectedAmount, now, req.user!.id, ledgerId);

      // If collected, deduct from driver's unpaid_commission
      if (status === 'collected') {
        db.prepare(`
          UPDATE driver_profiles
          SET unpaid_commission = MAX(0, unpaid_commission - ?)
          WHERE id = ?
        `).run(collectedAmount, entry.driver_id);
      }

      // Audit Log
      db.prepare(`
        INSERT INTO admin_audit_logs (
          id, admin_id, admin_email, action, entity_type, entity_id,
          old_value, new_value, reason, timestamp
        ) VALUES (?, ?, ?, 'COMMISSION_RECONCILIATION', 'finance', ?, ?, ?, ?, ?)
      `).run(
        `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        req.user!.id,
        req.user!.phone,
        ledgerId,
        entry.commission_status,
        status,
        reason || `Komissiya holati '${status}' ga oʻzgartirildi`,
        now
      );
    });

    reconcileTx();

    const updated = db.prepare('SELECT * FROM financial_ledger WHERE id = ?').get(ledgerId);

    res.json({
      success: true,
      message: 'Moliya yozuvi muvaffaqiyatli solishtirildi (reconciled).',
      entry: updated
    });
  } catch (err) {
    next(err);
  }
});
