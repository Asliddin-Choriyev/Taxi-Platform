# REST API va Real-Vaqt Protokoli Hujjati
## API Design and WebSocket Protocol Specification

**Loyiha:** Oʻzbekiston Mahalliy Taksi Agregator Platformasi (Andijon Sinov Loyihasi)  
**Hujjat kodi:** `docs/api-design.md`  
**Protokol:** HTTP/1.1 REST + WebSockets (`ws://`)  
**Format:** JSON  
**Holati:** Rasmiy API spetsifikatsiyasi

---

## 1. Umumiy Qoidalar

- **Asosiy URL:** `http://localhost:3001/api`
- **Autentifikatsiya:** `Authorization: Bearer <JWT_TOKEN>`
- **Standart muvaffaqiyat javobi:**
  ```json
  {
    "success": true,
    "message": "...",
    "data": { ... }
  }
  ```
- **Standart xatolik javobi:**
  ```json
  {
    "success": false,
    "error": "ERROR_CODE",
    "message": "Tushunarli xatolik matni"
  }
  ```

---

## 2. API Endpoints Roʻyxati

### 2.1. Autentifikatsiya (`/api/auth`)
- `POST /api/auth/register` — Yoʻlovchi roʻyxatdan oʻtishi
- `POST /api/auth/register-driver` — Haydovchi arizasi bilan roʻyxatdan oʻtishi
- `POST /api/auth/login` — Kirish (barcha rollar uchun)
- `GET /api/auth/me` — Joriy foydalanuvchi maʼlumotlari
- `PUT /api/auth/profile` — Profilni yangilash

### 2.2. Geografiya (`/api/geo`)
- `GET /api/geo/service-areas` — Barcha 5 ta xizmat hududini olish
- `POST /api/geo/validate-coverage` — Chiqish va borish koordinatalarining qamrovini tekshirish
- `PATCH /api/geo/service-areas/:id` — (Admin) Hudud maqomi, radiusi va noaniqlik izohini yangilash

### 2.3. Tariflar (`/api/pricing`)
- `GET /api/pricing` — Faol tarif konfiguratsiyasini olish
- `POST /api/pricing/estimate` — Koordinatalar boʻyicha yoʻl masofasi va narxni hisoblash
- `PUT /api/pricing/:id` — (Admin) Boshlangʻich narx, km narxi va komissiyani yangilash

### 2.4. Haydovchilar (`/api/drivers`)
- `GET /api/drivers/me` — Haydovchi oʻz profili va avtomobilini olish
- `PUT /api/drivers/status` — Onlayn / Oflayn rejimga oʻtish (Faqat tasdiqlangan haydovchilarga)
- `PUT /api/drivers/location` — Haydovchi GPS koordinatasini yangilash
- `PUT /api/drivers/vehicle` — Avtomobil maʼlumotlarini yangilash
- `GET /api/drivers` — (Admin) Barcha haydovchilar roʻyxati va holat filtri
- `PATCH /api/drivers/:id/verification` — (Admin) Haydovchini tasdiqlash, rad etish yoki toʻxtatish

### 2.5. Safarlar (`/api/rides`)
- `POST /api/rides` — (Passenger) Yangi safar buyurtmasini yaratish
- `GET /api/rides/active` — Faol joriy safarni olish
- `GET /api/rides/available` — (Driver) Boʻsh buyurtmalar roʻyxatini olish
- `POST /api/rides/:id/accept` — (Driver) Buyurtmani atomik qabul qilish (409 Conflict poyga holati himoyasi)
- `POST /api/rides/:id/arrive` — (Driver) "Yetib keldim" deb belgilash
- `POST /api/rides/:id/start` — (Driver) "Safarni boshlash"
- `POST /api/rides/:id/complete` — (Driver) Safarni yakunlash va naqd toʻlovni qayd etish
- `POST /api/rides/:id/cancel` — Safarni bekor qilish (sabab bilan)
- `POST /api/rides/:id/rate` — (Passenger) Yakunlangan safarga baho va fikr bildirish
- `GET /api/rides/history` — Safarlar tarixi
- `GET /api/rides` — (Admin) Safarlarni qidirish va monitoring

### 2.6. Moliya (`/api/finance`)
- `GET /api/finance/driver-summary` — (Driver) Haydovchining kunlik va jami sof daromadi, komissiyasi
- `GET /api/finance/ledger` — (Admin) Toʻliq moliya daftari (Financial Ledger) yozuvlari
- `POST /api/finance/reconcile/:ledgerId` — (Admin) Komissiya toʻlovini tasdiqlash (Reconcile)

### 2.7. Qoʻllab-quvvatlash (`/api/support`)
- `POST /api/support/tickets` — Murojaat yoki shikoyat yaratish
- `GET /api/support/my-tickets` — Foydalanuvchining oʻz murojaatlari
- `GET /api/support/tickets` — (Admin) Barcha murojaatlar
- `PATCH /api/support/tickets/:id` — (Admin) Murojaatga javob berish va yopish

### 2.8. Maʼmuriyat (`/api/admin`)
- `GET /api/admin/metrics` — Haqiqiy bozor koʻrsatkichlari (Yoʻlovchilar, haydovchilar, safarlar, moliya)
- `GET /api/admin/audit-logs` — Maʼmuriy audit jurnali
- `GET /api/admin/passengers` — Yoʻlovchilar roʻyxati
- `PATCH /api/admin/users/:id/status` — Foydalanuvchi hisobini toʻxtatish / faollashtirish

---

## 3. WebSocket Real-Vaqt Protokoli (`/ws`)

1. **Ulanish va Autentifikatsiya:**
   Klient ulanishi bilan tokenini yuboradi:
   ```json
   { "type": "auth", "token": "..." }
   ```
2. **Safarga obuna boʻlish:**
   ```json
   { "type": "subscribe_ride", "rideId": "ride_123" }
   ```
3. **Serverdan xabarlar:**
   - `new_ride_offer` — Onlayn haydovchilarga yangi buyurtma taklifi
   - `ride_status_change` — Safar holatining oʻzgarishi (`searching_for_driver` → `driver_assigned` → `completed`)
   - `driver_location_update` — Haydovchining xaritadagi jonli GPS koordinatalari
