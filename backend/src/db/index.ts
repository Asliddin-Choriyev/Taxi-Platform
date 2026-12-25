import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { config } from '../config/index.js';

// Ensure data directory exists
const dbDir = path.dirname(config.dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db: Database.Database = new Database(config.dbPath);

// Configure SQLite for high concurrency, durability and integrity
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('synchronous = NORMAL');

export function initDatabase() {
  db.exec(`
    -- Users table
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      phone TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('passenger', 'driver', 'admin')),
      full_name TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'uz',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- Passenger Profiles
    CREATE TABLE IF NOT EXISTS passenger_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      emergency_contact TEXT,
      default_pickup_address TEXT,
      created_at TEXT NOT NULL
    );

    -- Service Areas
    CREATE TABLE IF NOT EXISTS service_areas (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      name_uz TEXT NOT NULL,
      name_ru TEXT NOT NULL,
      name_en TEXT NOT NULL,
      country TEXT NOT NULL DEFAULT 'O‘zbekiston',
      region TEXT NOT NULL DEFAULT 'Andijon viloyati',
      district TEXT NOT NULL,
      locality TEXT NOT NULL,
      center_lat REAL NOT NULL,
      center_lng REAL NOT NULL,
      radius_meters REAL NOT NULL,
      verification_status TEXT NOT NULL CHECK(verification_status IN ('verified', 'pending_verification', 'rejected')),
      operational_status TEXT NOT NULL CHECK(operational_status IN ('active', 'inactive', 'temporarily_disabled', 'permanently_disabled')),
      ambiguity_notes TEXT,
      pricing_config_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      verified_at TEXT,
      verified_by TEXT REFERENCES users(id)
    );

    -- Pricing Configurations
    CREATE TABLE IF NOT EXISTS pricing_configs (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      service_area_id TEXT REFERENCES service_areas(id),
      base_fare_uzs REAL NOT NULL,
      price_per_km_uzs REAL NOT NULL,
      minimum_fare_uzs REAL NOT NULL,
      waiting_price_per_minute_uzs REAL NOT NULL DEFAULT 500,
      commission_percent REAL NOT NULL DEFAULT 10.0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- Driver Profiles
    CREATE TABLE IF NOT EXISTS driver_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      license_number TEXT NOT NULL,
      verification_status TEXT NOT NULL CHECK(verification_status IN ('draft', 'submitted', 'under_review', 'approved', 'rejected', 'suspended')),
      rejection_reason TEXT,
      is_online INTEGER NOT NULL DEFAULT 0,
      current_lat REAL,
      current_lng REAL,
      last_location_update TEXT,
      service_area_id TEXT REFERENCES service_areas(id),
      rating_average REAL NOT NULL DEFAULT 5.0,
      total_trips INTEGER NOT NULL DEFAULT 0,
      total_earnings REAL NOT NULL DEFAULT 0,
      unpaid_commission REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- Vehicles
    CREATE TABLE IF NOT EXISTS vehicles (
      id TEXT PRIMARY KEY,
      driver_id TEXT UNIQUE NOT NULL REFERENCES driver_profiles(id) ON DELETE CASCADE,
      make TEXT NOT NULL,
      model TEXT NOT NULL,
      color TEXT NOT NULL,
      plate_number TEXT UNIQUE NOT NULL,
      year INTEGER,
      created_at TEXT NOT NULL
    );

    -- Rides
    CREATE TABLE IF NOT EXISTS rides (
      id TEXT PRIMARY KEY,
      passenger_id TEXT NOT NULL REFERENCES users(id),
      passenger_name TEXT NOT NULL,
      passenger_phone TEXT NOT NULL,
      driver_id TEXT REFERENCES driver_profiles(id),
      driver_name TEXT,
      driver_phone TEXT,
      pickup_lat REAL NOT NULL,
      pickup_lng REAL NOT NULL,
      pickup_address TEXT NOT NULL,
      pickup_locality_id TEXT,
      dest_lat REAL NOT NULL,
      dest_lng REAL NOT NULL,
      dest_address TEXT NOT NULL,
      dest_locality_id TEXT,
      status TEXT NOT NULL CHECK(status IN (
        'requested',
        'searching_for_driver',
        'driver_assigned',
        'driver_en_route',
        'driver_arrived',
        'in_progress',
        'completed',
        'cancelled_by_passenger',
        'cancelled_by_driver',
        'no_driver_available',
        'expired',
        'disputed'
      )),
      distance_km REAL NOT NULL,
      estimated_fare_uzs REAL NOT NULL,
      final_fare_uzs REAL,
      platform_commission_uzs REAL,
      driver_earnings_uzs REAL,
      payment_method TEXT NOT NULL DEFAULT 'cash',
      payment_status TEXT NOT NULL DEFAULT 'pending' CHECK(payment_status IN ('pending', 'collected_by_driver', 'waived')),
      commission_status TEXT NOT NULL DEFAULT 'pending_collection' CHECK(commission_status IN ('pending_collection', 'collected', 'waived')),
      pricing_snapshot TEXT NOT NULL,
      cancellation_reason TEXT,
      cancelled_by TEXT,
      driver_current_lat REAL,
      driver_current_lng REAL,
      requested_at TEXT NOT NULL,
      assigned_at TEXT,
      arrived_at TEXT,
      started_at TEXT,
      completed_at TEXT,
      cancelled_at TEXT,
      rating INTEGER CHECK(rating IS NULL OR (rating >= 1 AND rating <= 5)),
      rating_comment TEXT
    );

    -- Ride Events Log (Audit trail for state machine)
    CREATE TABLE IF NOT EXISTS ride_events (
      id TEXT PRIMARY KEY,
      ride_id TEXT NOT NULL REFERENCES rides(id) ON DELETE CASCADE,
      from_status TEXT,
      to_status TEXT NOT NULL,
      actor_id TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      reason TEXT,
      metadata TEXT,
      timestamp TEXT NOT NULL
    );

    -- Support Tickets
    CREATE TABLE IF NOT EXISTS support_tickets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      user_role TEXT NOT NULL,
      user_name TEXT NOT NULL,
      user_phone TEXT NOT NULL,
      ride_id TEXT REFERENCES rides(id),
      category TEXT NOT NULL,
      subject TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'in_investigation', 'resolved', 'closed')),
      admin_notes TEXT,
      admin_response TEXT,
      resolved_at TEXT,
      resolved_by TEXT REFERENCES users(id),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- Financial Ledger
    CREATE TABLE IF NOT EXISTS financial_ledger (
      id TEXT PRIMARY KEY,
      ride_id TEXT UNIQUE NOT NULL REFERENCES rides(id),
      driver_id TEXT NOT NULL REFERENCES driver_profiles(id),
      passenger_id TEXT NOT NULL REFERENCES users(id),
      total_fare_uzs REAL NOT NULL,
      cash_collected_by_driver_uzs REAL NOT NULL,
      driver_earnings_uzs REAL NOT NULL,
      platform_commission_uzs REAL NOT NULL,
      commission_collected_uzs REAL NOT NULL DEFAULT 0,
      commission_status TEXT NOT NULL DEFAULT 'pending_collection' CHECK(commission_status IN ('pending_collection', 'collected', 'waived')),
      reconciled_at TEXT,
      reconciled_by TEXT REFERENCES users(id),
      created_at TEXT NOT NULL
    );

    -- Admin Audit Logs
    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL REFERENCES users(id),
      admin_email TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      old_value TEXT,
      new_value TEXT,
      reason TEXT,
      timestamp TEXT NOT NULL
    );

    -- Performance Indexes
    CREATE INDEX IF NOT EXISTS idx_rides_status ON rides(status);
    CREATE INDEX IF NOT EXISTS idx_rides_passenger ON rides(passenger_id);
    CREATE INDEX IF NOT EXISTS idx_rides_driver ON rides(driver_id);
    CREATE INDEX IF NOT EXISTS idx_driver_profiles_online ON driver_profiles(is_online, verification_status);
    CREATE INDEX IF NOT EXISTS idx_service_areas_status ON service_areas(verification_status, operational_status);
    CREATE INDEX IF NOT EXISTS idx_ledger_driver ON financial_ledger(driver_id);
    CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON support_tickets(status);
  `);
}
