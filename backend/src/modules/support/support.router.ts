import { Router, Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/index.js';
import { verifyAuth, requireRole, AuthenticatedRequest } from '../../middleware/auth.js';

export const supportRouter = Router();

const CreateTicketSchema = z.object({
  category: z.enum([
    'fare_dispute',
    'driver_behavior',
    'passenger_behavior',
    'lost_item',
    'service_area',
    'technical_issue',
    'other'
  ]),
  subject: z.string().min(3, 'Mavzu kamida 3 ta harfdan iborat boʻlishi kerak'),
  description: z.string().min(10, 'Tavsif kamida 10 ta belgidan iborat boʻlishi kerak'),
  rideId: z.string().optional()
});

// 1. Submit Ticket (Passenger or Driver)
supportRouter.post('/tickets', verifyAuth, (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const data = CreateTicketSchema.parse(req.body);
    const user = req.user!;
    const ticketId = `tkt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO support_tickets (
        id, user_id, user_role, user_name, user_phone,
        ride_id, category, subject, description, status,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?)
    `).run(
      ticketId,
      user.id,
      user.role,
      user.fullName,
      user.phone,
      data.rideId || null,
      data.category,
      data.subject,
      data.description,
      now,
      now
    );

    const created = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId);

    res.status(201).json({
      success: true,
      message: 'Murojaatingiz qabul qilindi. Tez orada koʻrib chiqiladi.',
      ticket: created
    });
  } catch (err) {
    next(err);
  }
});

// 2. Get User's Own Tickets
supportRouter.get('/my-tickets', verifyAuth, (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const tickets = db.prepare(`
      SELECT * FROM support_tickets
      WHERE user_id = ?
      ORDER BY created_at DESC
    `).all(req.user!.id);

    res.json({
      success: true,
      tickets
    });
  } catch (err) {
    next(err);
  }
});

// 3. Admin: List All Tickets
supportRouter.get('/tickets', verifyAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const status = req.query.status as string;

    let query = 'SELECT * FROM support_tickets';
    const params: any[] = [];

    if (status && status !== 'all') {
      query += ' WHERE status = ?';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC';

    const tickets = db.prepare(query).all(...params);

    res.json({
      success: true,
      tickets
    });
  } catch (err) {
    next(err);
  }
});

// 4. Admin: Respond and Update Ticket Status
const UpdateTicketSchema = z.object({
  status: z.enum(['open', 'in_investigation', 'resolved', 'closed']),
  adminNotes: z.string().optional(),
  adminResponse: z.string().optional()
});

supportRouter.patch('/tickets/:id', verifyAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const ticketId = req.params.id;
    const data = UpdateTicketSchema.parse(req.body);
    const now = new Date().toISOString();

    const existing: any = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId);
    if (!existing) {
      res.status(404).json({ success: false, error: 'NOT_FOUND', message: 'Murojaat topilmadi.' });
      return;
    }

    const isResolving = ['resolved', 'closed'].includes(data.status);

    db.prepare(`
      UPDATE support_tickets
      SET status = ?,
          admin_notes = COALESCE(?, admin_notes),
          admin_response = COALESCE(?, admin_response),
          resolved_at = CASE WHEN ? = 1 THEN ? ELSE resolved_at END,
          resolved_by = CASE WHEN ? = 1 THEN ? ELSE resolved_by END,
          updated_at = ?
      WHERE id = ?
    `).run(
      data.status,
      data.adminNotes || null,
      data.adminResponse || null,
      isResolving ? 1 : 0,
      now,
      isResolving ? 1 : 0,
      req.user!.id,
      now,
      ticketId
    );

    const updated = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(ticketId);

    res.json({
      success: true,
      message: 'Murojaat yangilandi.',
      ticket: updated
    });
  } catch (err) {
    next(err);
  }
});
