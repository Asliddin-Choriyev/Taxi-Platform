import bcrypt from 'bcryptjs';
import { db, initDatabase } from './index.js';

export function seedDatabase() {
  initDatabase();

  const now = new Date().toISOString();
  const salt = bcrypt.genSaltSync(10);

  // 1. Seed Users (Must be first for Foreign Keys)
  const userStmt = db.prepare(`
    INSERT INTO users (
      id, phone, password_hash, role, full_name, language, is_active, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      phone = excluded.phone,
      password_hash = excluded.password_hash,
      full_name = excluded.full_name,
      role = excluded.role,
      updated_at = excluded.updated_at
  `);

  // Administrator Account
  userStmt.run(
    'usr_admin_master',
    '+998901234567',
    bcrypt.hashSync('AdminPassword2026!', salt),
    'admin',
    'Bosh Maʼmur (Andijon Markaz)',
    'uz',
    1,
    now,
    now
  );

  // Sample Passenger Account
  userStmt.run(
    'usr_passenger_demo',
    '+998909876543',
    bcrypt.hashSync('PassengerPass123!', salt),
    'passenger',
    'Olimjon Qodirov',
    'uz',
    1,
    now,
    now
  );

  // Sample Approved Driver Account
  userStmt.run(
    'usr_driver_rustam',
    '+998935551234',
    bcrypt.hashSync('DriverPass123!', salt),
    'driver',
    'Rustam Haydarov',
    'uz',
    1,
    now,
    now
  );

  // Sample Submitted (Under Review) Driver Account
  userStmt.run(
    'usr_driver_jamshid',
    '+998941112233',
    bcrypt.hashSync('DriverPass123!', salt),
    'driver',
    'Jamshid Karimov',
    'uz',
    1,
    now,
    now
  );

  // 2. Passenger Profiles
  const passengerProfileStmt = db.prepare(`
    INSERT INTO passenger_profiles (
      id, user_id, emergency_contact, default_pickup_address, created_at
    ) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      emergency_contact = excluded.emergency_contact,
      default_pickup_address = excluded.default_pickup_address
  `);
  passengerProfileStmt.run(
    'prof_passenger_demo',
    'usr_passenger_demo',
    '+998900000000',
    'Poytugʻ dehqon bozori',
    now
  );

  // 3. Pricing Config
  const pricingStmt = db.prepare(`
    INSERT INTO pricing_configs (
      id, name, service_area_id, base_fare_uzs, price_per_km_uzs,
      minimum_fare_uzs, waiting_price_per_minute_uzs, commission_percent,
      is_active, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      base_fare_uzs = excluded.base_fare_uzs,
      price_per_km_uzs = excluded.price_per_km_uzs,
      minimum_fare_uzs = excluded.minimum_fare_uzs,
      commission_percent = excluded.commission_percent,
      updated_at = excluded.updated_at
  `);

  pricingStmt.run(
    'pricing_default_andijon',
    'Andijon Sinov Hududi Asosiy Tarifi',
    null,
    5000,
    2000,
    8000,
    500,
    10.0,
    1,
    now,
    now
  );

  // 4. Service Areas (All 5 Target Localities)
  const areaStmt = db.prepare(`
    INSERT INTO service_areas (
      id, code, name, name_uz, name_ru, name_en, country, region,
      district, locality, center_lat, center_lng, radius_meters,
      verification_status, operational_status, ambiguity_notes,
      pricing_config_id, created_at, updated_at, verified_at, verified_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      name_uz = excluded.name_uz,
      center_lat = excluded.center_lat,
      center_lng = excluded.center_lng,
      radius_meters = excluded.radius_meters,
      verification_status = excluded.verification_status,
      operational_status = excluded.operational_status,
      ambiguity_notes = excluded.ambiguity_notes,
      updated_at = excluded.updated_at
  `);

  // Locality 1: Poytugʻ (Izboskan district center - VERIFIED & ACTIVE)
  areaStmt.run(
    'area_poytug',
    'poytug',
    'Poytugʻ shahri',
    'Poytugʻ',
    'Пайтуг',
    'Poytug',
    'O‘zbekiston',
    'Andijon viloyati',
    'Izboskan tumani',
    'Poytugʻ shahri',
    40.8977,
    72.2449,
    4000,
    'verified',
    'active',
    'Izboskan tumani maʼmuriy markazi. Toʻliq tekshirilgan.',
    'pricing_default_andijon',
    now,
    now,
    now,
    'usr_admin_master'
  );

  // Locality 2: To‘rtko‘l (Izboskan district - PENDING_VERIFICATION & INACTIVE due to high ambiguity!)
  areaStmt.run(
    'area_tortkol',
    'tortkol',
    'To‘rtko‘l shaharchasi',
    'To‘rtko‘l',
    'Турткуль (Избаскан)',
    'Tortkol',
    'O‘zbekiston',
    'Andijon viloyati',
    'Izboskan tumani',
    'To‘rtko‘l shaharchasi',
    40.8825,
    72.1957,
    3000,
    'pending_verification',
    'inactive',
    'DIQQAT: Qoraqalpogʻistondagi yirik Toʻrtkoʻl shahri bilan toponimik noaniqlik mavjud. Ushbu hudud Izboskan tumanidagi Toʻrtkoʻl ekanligi administrator tomonidan tasdiqlanishi shart.',
    'pricing_default_andijon',
    now,
    now,
    null,
    null
  );

  // Locality 3: Logumbek (Izboskan district - VERIFIED & ACTIVE)
  areaStmt.run(
    'area_logumbek',
    'logumbek',
    'Lugʻumbek qishlogʻi',
    'Logumbek',
    'Лугумбек',
    'Logumbek',
    'O‘zbekiston',
    'Andijon viloyati',
    'Izboskan tumani',
    'Lugʻumbek MFY',
    40.9822,
    72.2192,
    3500,
    'verified',
    'active',
    'Izboskan tumani qishloq fuqarolar yigʻini hududi. Tarixiy Logʻumbektepa yaqinida.',
    'pricing_default_andijon',
    now,
    now,
    now,
    'usr_admin_master'
  );

  // Locality 4: Paxtaobod (Paxtaobod district center - VERIFIED & ACTIVE)
  areaStmt.run(
    'area_paxtaobod',
    'paxtaobod',
    'Paxtaobod shahri',
    'Paxtaobod',
    'Пахтаабад',
    'Pakhtaabad',
    'O‘zbekiston',
    'Andijon viloyati',
    'Paxtaobod tumani',
    'Paxtaobod shahri',
    40.9283,
    72.4992,
    5000,
    'verified',
    'active',
    'Paxtaobod tumani maʼmuriy markazi. Tentaksoy temir yoʻl stansiyasi hududi.',
    'pricing_default_andijon',
    now,
    now,
    now,
    'usr_admin_master'
  );

  // Locality 5: Madaniyat (Paxtaobod district border customs post - VERIFIED & ACTIVE)
  areaStmt.run(
    'area_madaniyat',
    'madaniyat',
    'Madaniyat shaharchasi / Chegara posti',
    'Madaniyat',
    'Маданият (граница)',
    'Madaniyat',
    'O‘zbekiston',
    'Andijon viloyati',
    'Paxtaobod tumani',
    'Madaniyat shaharchasi (Toshqoʻrgʻon MFY)',
    40.9240,
    72.4704,
    3500,
    'verified',
    'active',
    'Paxtaobod tumanidagi Madaniyat chegara bojxona posti va sihatgoh zonasi. Qoʻrgʻontepadagi Madaniyat bilan adashtirilmasin.',
    'pricing_default_andijon',
    now,
    now,
    now,
    'usr_admin_master'
  );

  // 5. Driver Profiles & Vehicles
  const driverProfileStmt = db.prepare(`
    INSERT INTO driver_profiles (
      id, user_id, license_number, verification_status, rejection_reason,
      is_online, current_lat, current_lng, last_location_update,
      service_area_id, rating_average, total_trips, total_earnings,
      unpaid_commission, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      verification_status = excluded.verification_status,
      license_number = excluded.license_number,
      is_online = excluded.is_online,
      current_lat = excluded.current_lat,
      current_lng = excluded.current_lng,
      updated_at = excluded.updated_at
  `);

  driverProfileStmt.run(
    'drv_rustam',
    'usr_driver_rustam',
    'AA 8765432',
    'approved',
    null,
    1,
    40.8990,
    72.2460,
    now,
    'area_poytug',
    4.95,
    34,
    512000,
    51200,
    now,
    now
  );

  const vehicleStmt = db.prepare(`
    INSERT INTO vehicles (
      id, driver_id, make, model, color, plate_number, year, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      make = excluded.make,
      model = excluded.model,
      color = excluded.color,
      plate_number = excluded.plate_number
  `);

  vehicleStmt.run(
    'veh_rustam',
    'drv_rustam',
    'Chevrolet',
    'Cobalt',
    'Oq',
    '60 A 777 BA',
    2022,
    now
  );

  driverProfileStmt.run(
    'drv_jamshid',
    'usr_driver_jamshid',
    'AB 1122334',
    'submitted',
    null,
    0,
    40.9280,
    72.4990,
    now,
    'area_paxtaobod',
    5.0,
    0,
    0,
    0,
    now,
    now
  );

  vehicleStmt.run(
    'veh_jamshid',
    'drv_jamshid',
    'Chevrolet',
    'Damas',
    'Kumush',
    '60 B 432 CA',
    2021,
    now
  );

  console.log('Database seeded successfully with 5 localities, admin, driver, and passenger.');
}

if (process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js')) {
  seedDatabase();
}
