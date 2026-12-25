import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '../../db/index.js';
import { signToken, verifyAuth, AuthenticatedRequest } from '../../middleware/auth.js';

export const authRouter = Router();

// Validation Schemas
const RegisterPassengerSchema = z.object({
  phone: z.string().regex(/^\+998\d{9}$/, 'Telefon raqam +998XXXXXXXXX formatida boʻlishi kerak'),
  password: z.string().min(6, 'Parol kamida 6 ta belgidan iborat boʻlishi kerak'),
  fullName: z.string().min(2, 'Ism kamida 2 ta harfdan iborat boʻlishi kerak'),
  language: z.enum(['uz', 'ru', 'en']).default('uz')
});

const RegisterDriverSchema = z.object({
  phone: z.string().regex(/^\+998\d{9}$/, 'Telefon raqam +998XXXXXXXXX formatida boʻlishi kerak'),
  password: z.string().min(6, 'Parol kamida 6 ta belgidan iborat boʻlishi kerak'),
  fullName: z.string().min(2, 'Ism kamida 2 ta harfdan iborat boʻlishi kerak'),
  licenseNumber: z.string().min(5, 'Haydovchilik guvohnomasi raqami kiritilishi shart'),
  make: z.string().min(2, 'Avtomobil ishlab chiqaruvchisi (masalan Chevrolet)'),
  model: z.string().min(2, 'Avtomobil modeli (Cobalt, Lacetti, Damas...)'),
  color: z.string().min(2, 'Avtomobil rangi'),
  plateNumber: z.string().min(5, 'Davlat raqami (masalan 60 A 777 BA)'),
  year: z.number().int().min(1990).max(2030).optional(),
  serviceAreaId: z.string().optional()
});

const LoginSchema = z.object({
  phone: z.string().min(9, 'Telefon raqam kiritilishi shart'),
  password: z.string().min(1, 'Parol kiritilishi shart')
});

// 1. Register Passenger
authRouter.post('/register', (req, res, next) => {
  try {
    const data = RegisterPassengerSchema.parse(req.body);
    const normalizedPhone = data.phone.trim();

    const existingUser = db.prepare('SELECT id FROM users WHERE phone = ?').get(normalizedPhone);
    if (existingUser) {
      res.status(409).json({
        success: false,
        error: 'PHONE_EXISTS',
        message: 'Ushbu telefon raqami bilan hisob allaqachon roʻyxatdan oʻtgan.'
      });
      return;
    }

    const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();
    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(data.password, salt);

    const insertUser = db.transaction(() => {
      db.prepare(`
        INSERT INTO users (id, phone, password_hash, role, full_name, language, is_active, created_at, updated_at)
        VALUES (?, ?, ?, 'passenger', ?, ?, 1, ?, ?)
      `).run(userId, normalizedPhone, passwordHash, data.fullName, data.language, now, now);

      db.prepare(`
        INSERT INTO passenger_profiles (id, user_id, emergency_contact, default_pickup_address, created_at)
        VALUES (?, ?, NULL, NULL, ?)
      `).run(`prof_${userId}`, userId, now);
    });

    insertUser();

    const token = signToken({
      id: userId,
      phone: normalizedPhone,
      role: 'passenger',
      fullName: data.fullName
    });

    res.status(201).json({
      success: true,
      message: 'Yoʻlovchi hisobi muvaffaqiyatli yaratildi.',
      token,
      user: {
        id: userId,
        phone: normalizedPhone,
        role: 'passenger',
        fullName: data.fullName,
        language: data.language
      }
    });
  } catch (err) {
    next(err);
  }
});

// 2. Register Driver
authRouter.post('/register-driver', (req, res, next) => {
  try {
    const data = RegisterDriverSchema.parse(req.body);
    const normalizedPhone = data.phone.trim();

    const existingUser = db.prepare('SELECT id FROM users WHERE phone = ?').get(normalizedPhone);
    if (existingUser) {
      res.status(409).json({
        success: false,
        error: 'PHONE_EXISTS',
        message: 'Ushbu telefon raqami bilan hisob allaqachon mavjud.'
      });
      return;
    }

    const existingPlate = db.prepare('SELECT id FROM vehicles WHERE plate_number = ?').get(data.plateNumber.toUpperCase());
    if (existingPlate) {
      res.status(409).json({
        success: false,
        error: 'PLATE_EXISTS',
        message: 'Ushbu davlat raqamli avtomobil allaqachon roʻyxatdan oʻtgan.'
      });
      return;
    }

    const userId = `usr_drv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const driverId = `drv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const vehicleId = `veh_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();
    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(data.password, salt);

    const insertDriver = db.transaction(() => {
      db.prepare(`
        INSERT INTO users (id, phone, password_hash, role, full_name, language, is_active, created_at, updated_at)
        VALUES (?, ?, ?, 'driver', ?, 'uz', 1, ?, ?)
      `).run(userId, normalizedPhone, passwordHash, data.fullName, now, now);

      db.prepare(`
        INSERT INTO driver_profiles (
          id, user_id, license_number, verification_status, rejection_reason,
          is_online, service_area_id, rating_average, total_trips, total_earnings,
          unpaid_commission, created_at, updated_at
        ) VALUES (?, ?, ?, 'submitted', NULL, 0, ?, 5.0, 0, 0, 0, ?, ?)
      `).run(driverId, userId, data.licenseNumber, data.serviceAreaId || 'area_poytug', now, now);

      db.prepare(`
        INSERT INTO vehicles (id, driver_id, make, model, color, plate_number, year, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        vehicleId,
        driverId,
        data.make,
        data.model,
        data.color,
        data.plateNumber.toUpperCase(),
        data.year || null,
        now
      );
    });

    insertDriver();

    const token = signToken({
      id: userId,
      phone: normalizedPhone,
      role: 'driver',
      fullName: data.fullName
    });

    res.status(201).json({
      success: true,
      message: 'Haydovchi arizasi qabul qilindi. Administrator tomonidan tekshirilishi kutilmoqda.',
      token,
      user: {
        id: userId,
        phone: normalizedPhone,
        role: 'driver',
        fullName: data.fullName,
        driverStatus: 'submitted'
      }
    });
  } catch (err) {
    next(err);
  }
});

// 3. Login
authRouter.post('/login', (req, res, next) => {
  try {
    const data = LoginSchema.parse(req.body);
    const phone = data.phone.trim();

    const user: any = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone);
    if (!user) {
      res.status(401).json({
        success: false,
        error: 'INVALID_CREDENTIALS',
        message: 'Telefon raqami yoki parol notoʻgʻri.'
      });
      return;
    }

    if (!user.is_active) {
      res.status(403).json({
        success: false,
        error: 'ACCOUNT_SUSPENDED',
        message: 'Hisobingiz maʼmuriyat tomonidan toʻxtatilgan.'
      });
      return;
    }

    const isMatch = bcrypt.compareSync(data.password, user.password_hash);
    if (!isMatch) {
      res.status(401).json({
        success: false,
        error: 'INVALID_CREDENTIALS',
        message: 'Telefon raqami yoki parol notoʻgʻri.'
      });
      return;
    }

    let driverInfo = null;
    if (user.role === 'driver') {
      const driver: any = db.prepare('SELECT * FROM driver_profiles WHERE user_id = ?').get(user.id);
      if (driver) {
        const vehicle = db.prepare('SELECT * FROM vehicles WHERE driver_id = ?').get(driver.id);
        driverInfo = {
          driverId: driver.id,
          verificationStatus: driver.verification_status,
          rejectionReason: driver.rejection_reason,
          isOnline: Boolean(driver.is_online),
          vehicle
        };
      }
    }

    const token = signToken({
      id: user.id,
      phone: user.phone,
      role: user.role,
      fullName: user.full_name
    });

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        phone: user.phone,
        role: user.role,
        fullName: user.full_name,
        language: user.language,
        driverInfo
      }
    });
  } catch (err) {
    next(err);
  }
});

// 4. Get Current User Profile (me)
authRouter.get('/me', verifyAuth, (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const user: any = db.prepare('SELECT id, phone, role, full_name, language, is_active, created_at FROM users WHERE id = ?').get(req.user!.id);
    if (!user) {
      res.status(404).json({ success: false, error: 'USER_NOT_FOUND', message: 'Foydalanuvchi topilmadi.' });
      return;
    }

    let extra: any = {};
    if (user.role === 'driver') {
      const driver: any = db.prepare('SELECT * FROM driver_profiles WHERE user_id = ?').get(user.id);
      if (driver) {
        const vehicle = db.prepare('SELECT * FROM vehicles WHERE driver_id = ?').get(driver.id);
        extra.driverProfile = {
          ...driver,
          isOnline: Boolean(driver.is_online),
          vehicle
        };
      }
    } else if (user.role === 'passenger') {
      const profile = db.prepare('SELECT * FROM passenger_profiles WHERE user_id = ?').get(user.id);
      extra.passengerProfile = profile;
    }

    res.json({
      success: true,
      user: {
        ...user,
        ...extra
      }
    });
  } catch (err) {
    next(err);
  }
});

// 5. Update Profile
authRouter.put('/profile', verifyAuth, (req: AuthenticatedRequest, res: Response, next) => {
  try {
    const UpdateSchema = z.object({
      fullName: z.string().min(2).optional(),
      language: z.enum(['uz', 'ru', 'en']).optional(),
      emergencyContact: z.string().optional(),
      defaultPickupAddress: z.string().optional()
    });

    const data = UpdateSchema.parse(req.body);
    const now = new Date().toISOString();

    if (data.fullName || data.language) {
      db.prepare(`
        UPDATE users 
        SET full_name = COALESCE(?, full_name), 
            language = COALESCE(?, language),
            updated_at = ?
        WHERE id = ?
      `).run(data.fullName || null, data.language || null, now, req.user!.id);
    }

    if (req.user!.role === 'passenger' && (data.emergencyContact !== undefined || data.defaultPickupAddress !== undefined)) {
      db.prepare(`
        UPDATE passenger_profiles
        SET emergency_contact = COALESCE(?, emergency_contact),
            default_pickup_address = COALESCE(?, default_pickup_address)
        WHERE user_id = ?
      `).run(data.emergencyContact || null, data.defaultPickupAddress || null, req.user!.id);
    }

    res.json({
      success: true,
      message: 'Profil maʼlumotlari muvaffaqiyatli yangilandi.'
    });
  } catch (err) {
    next(err);
  }
});
