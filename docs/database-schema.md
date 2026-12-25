# Maʼlumotlar Bazasi Sxemasi Hujjati
## Database Schema Specification — Andijan Taxi Marketplace

**Loyiha:** Oʻzbekiston Mahalliy Taksi Agregator Platformasi (Andijon Sinov Loyihasi)  
**Hujjat kodi:** `docs/database-schema.md`  
**Dvigatel:** SQLite 3 (`better-sqlite3`, WAL mode, Foreign Keys yoqilgan)  
**Fayl manzili:** `data/taxi.db`  
**Holati:** Rasmiy maʼlumotlar tuzilmasi

---

## 1. Umumiy Prinsiplar

1. **Haqiqiy doimiy saqlash (Real Persistence):** Foydalanuvchi hisoblari, buyurtmalar tarixi, haydovchi verifikatsiyasi va moliya daftari brauzer `localStorage`ga bogʻliq emas. Barcha maʼlumotlar serverdagi SQLite faylida tranzaksiyaviy tarzda saqlanadi.
2. **ACID Tranzaksiyalari:** Barcha muhim holat oʻzgarishlari (buyurtmani qabul qilish, safarni yakunlash, komissiyani qayd etish) `BEGIN IMMEDIATE` / `db.transaction()` orqali amalga oshiriladi.
3. **Bogʻliqlik butunligi (Referential Integrity):** SQLiteʼda `PRAGMA foreign_keys = ON;` qatʼiy yoqilgan.

---

## 2. Jadvallar Sxemasi (Entity-Relationship)

```mermaid
erDiagram
    USERS ||--o| PASSENGER_PROFILES : has
    USERS ||--o| DRIVER_PROFILES : has
    DRIVER_PROFILES ||--|| VEHICLES : drives
    DRIVER_PROFILES ||--o{ RIDES : fulfills
    USERS ||--o{ RIDES : requests
    SERVICE_AREAS ||--o{ PRICING_CONFIGS : applies
    SERVICE_AREAS ||--o{ DRIVER_PROFILES : operates_in
    RIDES ||--o{ RIDE_EVENTS : logs
    RIDES ||--o| FINANCIAL_LEDGER : records
    USERS ||--o{ SUPPORT_TICKETS : creates
    USERS ||--o{ ADMIN_AUDIT_LOGS : performs
```

---

## 3. Jadval Taʼriflari

### 3.1. `users` (Foydalanuvchilar hisobi)
| Ustun | Tipi | Cheklov | Izoh |
| :--- | :--- | :--- | :--- |
| `id` | TEXT | PRIMARY KEY | Foydalanuvchi unikal identifikatori (`usr_...`) |
| `phone` | TEXT | UNIQUE, NOT NULL | Telefon raqami (`+998XXXXXXXXX`) |
| `password_hash` | TEXT | NOT NULL | Bcrypt xesh |
| `role` | TEXT | NOT NULL | `passenger` \| `driver` \| `admin` |
| `full_name` | TEXT | NOT NULL | Ism va familiya |
| `language` | TEXT | DEFAULT 'uz' | Tanlangan til (`uz`, `ru`, `en`) |
| `is_active` | INTEGER | DEFAULT 1 | Hisob holati (1: faol, 0: bloklangan) |
| `created_at` | TEXT | NOT NULL | ISO 8601 sana |
| `updated_at` | TEXT | NOT NULL | ISO 8601 sana |

### 3.2. `driver_profiles` (Haydovchilar profili)
| Ustun | Tipi | Cheklov | Izoh |
| :--- | :--- | :--- | :--- |
| `id` | TEXT | PRIMARY KEY | Haydovchi ID (`drv_...`) |
| `user_id` | TEXT | UNIQUE, FK `users(id)` | Tegishli foydalanuvchi |
| `license_number` | TEXT | NOT NULL | Haydovchilik guvohnomasi raqami |
| `verification_status` | TEXT | NOT NULL | `draft` \| `submitted` \| `under_review` \| `approved` \| `rejected` \| `suspended` |
| `rejection_reason` | TEXT | NULL | Rad etilish sababi |
| `is_online` | INTEGER | DEFAULT 0 | Onlayn / Oflayn holati |
| `current_lat` | REAL | NULL | Oxirgi kenglik |
| `current_lng` | REAL | NULL | Oxirgi uzunlik |
| `last_location_update`| TEXT | NULL | GPS maʼlumoti oxirgi yangilanish vaqti |
| `service_area_id` | TEXT | FK `service_areas(id)`| Asosiy xizmat hududi |
| `rating_average` | REAL | DEFAULT 5.0 | Oʻrtacha baho |
| `total_trips` | INTEGER | DEFAULT 0 | Bajarilgan jami safarlar soni |
| `total_earnings` | REAL | DEFAULT 0 | Jami daromad (UZS) |
| `unpaid_commission` | REAL | DEFAULT 0 | Toʻlanmagan platforma komissiyasi (UZS) |
| `created_at` | TEXT | NOT NULL | ISO 8601 |
| `updated_at` | TEXT | NOT NULL | ISO 8601 |

### 3.3. `vehicles` (Avtomashinalar)
| Ustun | Tipi | Cheklov | Izoh |
| :--- | :--- | :--- | :--- |
| `id` | TEXT | PRIMARY KEY | Avtomobil ID |
| `driver_id` | TEXT | UNIQUE, FK `driver_profiles(id)` | Biriktirilgan haydovchi |
| `make` | TEXT | NOT NULL | Ishlab chiqaruvchi (Chevrolet va h.k.) |
| `model` | TEXT | NOT NULL | Rusumi (Cobalt, Lacetti, Damas...) |
| `color` | TEXT | NOT NULL | Rangi (Oq, Kumush, Qora...) |
| `plate_number` | TEXT | UNIQUE, NOT NULL | Davlat raqami (masalan `60 A 777 BA`) |
| `year` | INTEGER | NULL | Ishlab chiqarilgan yili |

### 3.4. `service_areas` (Xizmat hududlari)
| Ustun | Tipi | Cheklov | Izoh |
| :--- | :--- | :--- | :--- |
| `id` | TEXT | PRIMARY KEY | Hudud kodi (`area_poytug`, `area_tortkol`...) |
| `code` | TEXT | UNIQUE, NOT NULL | Qisqa kod |
| `name` | TEXT | NOT NULL | Standart nom |
| `name_uz` | TEXT | NOT NULL | Oʻzbekcha nomi |
| `name_ru` | TEXT | NOT NULL | Ruscha nomi |
| `name_en` | TEXT | NOT NULL | Inglizcha nomi |
| `district` | TEXT | NOT NULL | Tuman nomi (Izboskan, Paxtaobod) |
| `locality` | TEXT | NOT NULL | Aholi punkti |
| `center_lat` | REAL | NOT NULL | Markaz kengligi |
| `center_lng` | REAL | NOT NULL | Markaz uzunligi |
| `radius_meters` | REAL | NOT NULL | Xizmat radiusi (metrda) |
| `verification_status`| TEXT | NOT NULL | `verified` \| `pending_verification` \| `rejected` |
| `operational_status` | TEXT | NOT NULL | `active` \| `inactive` \| `temporarily_disabled` |
| `ambiguity_notes` | TEXT | NULL | Toponimik noaniqlik izohi |

### 3.5. `pricing_configs` (Tarif sozlamalari)
| Ustun | Tipi | Cheklov | Izoh |
| :--- | :--- | :--- | :--- |
| `id` | TEXT | PRIMARY KEY | Tarif ID |
| `name` | TEXT | NOT NULL | Tarif nomi |
| `base_fare_uzs` | REAL | NOT NULL | Boshlangʻich narx (masalan: 5 000 soʻm) |
| `price_per_km_uzs` | REAL | NOT NULL | 1 km narxi (masalan: 2 000 soʻm) |
| `minimum_fare_uzs` | REAL | NOT NULL | Minimal narx (masalan: 8 000 soʻm) |
| `waiting_price_per_minute_uzs` | REAL | DEFAULT 500 | Kutish daqiqasi narxi |
| `commission_percent` | REAL | DEFAULT 10.0 | Platforma komissiyasi (%) |
| `is_active` | INTEGER | DEFAULT 1 | Faollik holati |

### 3.6. `rides` (Safar buyurtmalari)
| Ustun | Tipi | Cheklov | Izoh |
| :--- | :--- | :--- | :--- |
| `id` | TEXT | PRIMARY KEY | Buyurtma ID (`ride_...`) |
| `passenger_id` | TEXT | FK `users(id)` | Yoʻlovchi |
| `driver_id` | TEXT | FK `driver_profiles(id)` | Qabul qilgan haydovchi |
| `pickup_lat` | REAL | NOT NULL | Chiqish nuqtasi kengligi |
| `pickup_lng` | REAL | NOT NULL | Chiqish nuqtasi uzunligi |
| `pickup_address` | TEXT | NOT NULL | Chiqish manzili matni |
| `dest_lat` | REAL | NOT NULL | Borish nuqtasi kengligi |
| `dest_lng` | REAL | NOT NULL | Borish nuqtasi uzunligi |
| `dest_address` | TEXT | NOT NULL | Borish manzili matni |
| `status` | TEXT | NOT NULL | Buyurtma holati (`requested`...`completed`) |
| `distance_km` | REAL | NOT NULL | Yoʻl masofasi (km) |
| `estimated_fare_uzs` | REAL | NOT NULL | Moʻljallangan narx |
| `final_fare_uzs` | REAL | NULL | Yakuniy toʻlov narxi |
| `platform_commission_uzs`| REAL | NULL | Platforma komissiyasi summasi |
| `driver_earnings_uzs` | REAL | NULL | Haydovchi sof daromadi |
| `payment_method` | TEXT | DEFAULT 'cash' | Toʻlov turi (faqat naqd pul) |
| `payment_status` | TEXT | DEFAULT 'pending' | `pending` \| `collected_by_driver` |
| `commission_status` | TEXT | DEFAULT 'pending_collection'| `pending_collection` \| `collected` |
| `pricing_snapshot` | TEXT | NOT NULL | Tarif nusxasi (JSON) |
| `requested_at` | TEXT | NOT NULL | Buyurtma berilgan vaqt |
| `completed_at` | TEXT | NULL | Yakunlangan vaqt |
| `rating` | INTEGER | NULL | Yoʻlovchi bahosi (1 dan 5 gacha) |

### 3.7. `financial_ledger` (Moliya daftari)
| Ustun | Tipi | Cheklov | Izoh |
| :--- | :--- | :--- | :--- |
| `id` | TEXT | PRIMARY KEY | Ledger yozuvi ID (`led_...`) |
| `ride_id` | TEXT | UNIQUE, FK `rides(id)` | Tegishli safar |
| `driver_id` | TEXT | FK `driver_profiles(id)` | Haydovchi |
| `passenger_id` | TEXT | FK `users(id)` | Yoʻlovchi |
| `total_fare_uzs` | REAL | NOT NULL | Jami toʻlangan naqd summa |
| `cash_collected_by_driver_uzs` | REAL | NOT NULL | Haydovchi olgan naqd pul |
| `driver_earnings_uzs` | REAL | NOT NULL | Haydovchi ulushi |
| `platform_commission_uzs` | REAL | NOT NULL | Platforma komissiyasi |
| `commission_collected_uzs` | REAL | DEFAULT 0 | Platforma hisobiga amalda tushgan pul |
| `commission_status` | TEXT | NOT NULL | `pending_collection` \| `collected` \| `waived` |

---

## 4. Tranzaksiya Xavfsizligi va Indekslar

Quyidagi indekslar soʻrovlar tezligini taʼminlash uchun yaratiladi:
- `CREATE INDEX idx_rides_status ON rides(status);`
- `CREATE INDEX idx_rides_passenger ON rides(passenger_id);`
- `CREATE INDEX idx_rides_driver ON rides(driver_id);`
- `CREATE INDEX idx_driver_profiles_online ON driver_profiles(is_online, verification_status);`
- `CREATE INDEX idx_service_areas_status ON service_areas(verification_status, operational_status);`
- `CREATE INDEX idx_ledger_driver ON financial_ledger(driver_id);`
