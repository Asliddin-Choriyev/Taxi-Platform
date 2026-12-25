# Tizim Arxitekturasi Hujjati
## System Architecture Specification — Andijan Taxi Aggregation Platform

**Loyiha:** Oʻzbekiston Mahalliy Taksi Agregator Platformasi (Andijon Sinov Loyihasi)  
**Hujjat kodi:** `docs/architecture.md`  
**Sana:** 2026-yil noyabr  
**Holati:** Rasmiy meʼmoriy asoslar

---

## 1. Arxitektura Tanlovi va Asoslash

Loyiha uchun **Modulli Monolit (Modular Monolith)** arxitekturasi tanlandi.

### 1.1. Nega Modulli Monolit?
1. **Ortiqcha murakkablikdan xoli:** Mikroxizmatlar (microservices) koʻplab alohida serverlar, xabarlar navbati (Kafka, RabbitMQ) va taqsimlangan tranzaksiyalarni talab qiladi. Sinov loyihasi (MVP) uchun bu ortiqcha xarajat va nosozlik nuqtalarini koʻpaytiradi.
2. **Kuchsiz internet sharoitida ishonchlilik:** Oʻzbekistonning tuman va qishloq joylarida mobil internet tez-tez uzilib turishi mumkin. Yagona ixcham backend tranzaksiyalarni bitta tranzaksiya doirasida (ACID) xavfsiz yakunlaydi.
3. **Mustaqil modullar:** Tizim kod bazasi ichida aniq chegaralangan modullarga (Auth, Geography, Pricing, Rides, Finance, Admin) boʻlingan. Kelgusida zarurat tugʻilganda har bir modulni alohida xizmatga ajratish juda oson.

---

## 2. Texnologik Stek va Baholangan Muqobillar

| Komponent | Tanlangan Yechim | Baholangan va Rad Etilgan Muqobil | Rad Etish Sababi |
| :--- | :--- | :--- | :--- |
| **Backend tili va runtime** | Node.js (v24), TypeScript, Express | Python / Django, Go | TypeScript butun stekda (frontend va backend) yagona tip xavfsizligini (`shared/types.ts`) taʼminlaydi; kutubxonalar boyligi. |
| **Maʼlumotlar bazasi** | SQLite 3 (`better-sqlite3`, WAL mode) | Supabase (PostgreSQL), Firebase Firestore | **Nol byudjet va Oʻzbekiston qonuni:** Supabase/Firebase bepul tarifida soʻrovlar cheklovi bor, kredit karta talab qilishi mumkin va eng asosiysi serverlari xorijda joylashgan (OʻRQ-547-sonli Shaxsga doir maʼlumotlar qonuni 27¹-moddasiga binoan maʼlumotlar Oʻzbekistonda saqlanishi kerak). SQLite esa 100% lokal, nol xarajatli, tranzaksiyaviy (ACID) va bitta faylda qulay saqlanadi. |
| **Xaritalash (Maps)** | Leaflet.js + OpenStreetMap (OSM) plitkalari | Google Maps JavaScript API, Mapbox | Google Maps va Mapbox har oy bepul kvotadan soʻng kredit kartadan avtomatik pul yechadi (Paid API taqiqlangan). OSM va Leaflet 100% bepul va ochiq kodli. |
| **Marshrutlash (Routing)** | Mahalliy yoʻl koeffitsiyenti (Haversine + 1.25–1.35x egri-bugrilik faktori) va bepul OSRM provayder interfeysi | Pullik Google Distance Matrix API | Nol xarajat, kafolatlangan offline / lokal hisoblash qobiliyati. |
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide Icons | Next.js, Flutter | React + Vite yengil, tez yuklanadi, har qanday mobil brauzerda (PWA sifatida) oson oʻrnatiladi va ishlaydi. |
| **Real-vaqt yangilanishi** | WebSockets (`ws`) + Polling fallback | Pusher, Firebase Realtime Database | Pusher pullik kvotalarga ega. Boshqariladigan ichki WebSocket server bepul va toʻliq nazorat ostida. |

---

## 3. Tizim Blok Sxemasi

```mermaid
flowchart TD
    subgraph Foydalanuvchilar["Mijozlar (Foydalanuvchi qatlami)"]
        PassengerApp["Yoʻlovchi PWA (Mobil)"]
        DriverApp["Haydovchi PWA (Mobil)"]
        AdminDashboard["Maʼmur Dashboard (Desktop / Mobil)"]
    end

    subgraph API_Gateway["Express API Gateway & Security"]
        AuthMiddleware["JWT & Rol Tekshiruvi"]
        RateLimiter["Soʻrovlar Cheklovi (Rate Limiter)"]
        InputValidator["Zod Schema Validatsiya"]
    end

    subgraph Core_Modules["Backend Modullari (Modulli Monolit)"]
        AuthModule["Autentifikatsiya & Foydalanuvchilar"]
        GeoModule["Geografiya & Xizmat Hududlari (Andijon)"]
        PricingModule["Dinamik Tarif Dvigateli"]
        RideStateMachine["Buyurtmalar Holat Mashinasi (Dispatch)"]
        FinanceLedger["Moliya & Naqd Pul Daftari"]
        SupportModule["Shikoyat & Qoʻllab-quvvatlash"]
        AuditModule["Admin Audit Jurnali"]
        RealtimeEngine["WebSocket & Voqealar Jonli Tarqatuvchi"]
    end

    subgraph Storage["Maʼlumotlar Saqlash"]
        SQLiteDB[("SQLite 3 DB (WAL Mode)\ntaxi.db")]
    end

    PassengerApp --> API_Gateway
    DriverApp --> API_Gateway
    AdminDashboard --> API_Gateway

    API_Gateway --> AuthModule
    API_Gateway --> GeoModule
    API_Gateway --> PricingModule
    API_Gateway --> RideStateMachine
    API_Gateway --> FinanceLedger
    API_Gateway --> SupportModule
    API_Gateway --> AuditModule

    RideStateMachine <--> RealtimeEngine
    RealtimeEngine -.->|Jonli yangilanishlar| PassengerApp
    RealtimeEngine -.->|Buyurtma taklifi| DriverApp

    Core_Modules --> SQLiteDB
```

---

## 4. Asosiy Ish Oqimi va Holat Mashinasi (Ride Lifecycle State Machine)

Buyurtma oʻz hayotiy siklida faqatgina ruxsat etilgan holatlar boʻyicha siljiydi. Ruxsatsiz holatga oʻtish backend tomonidan darhol bekor qilinadi.

```mermaid
stateDiagram-v2
    [*] --> requested: Yoʻlovchi buyurtma berdi
    requested --> searching_for_driver: Hudud tekshirildi, tarif hisoblandi
    
    searching_for_driver --> driver_assigned: Mos haydovchi qabul qildi (Atomik tranzaksiya)
    searching_for_driver --> no_driver_available: Boʻsh haydovchi topilmadi yoki rad etildi
    searching_for_driver --> cancelled_by_passenger: Yoʻlovchi qidiruv paytida bekor qildi
    
    driver_assigned --> driver_en_route: Haydovchi yoʻlga chiqdi
    driver_en_route --> driver_arrived: Haydovchi manzilga yetib keldi
    driver_arrived --> in_progress: Yoʻlovchi oʻtirdi, safar boshlandi
    
    in_progress --> completed: Manzilga yetib kelindi, naqd toʻlov qayd etildi
    
    driver_assigned --> cancelled_by_driver: Haydovchi uzrli sabab bilan bekor qildi
    driver_assigned --> cancelled_by_passenger: Yoʻlovchi bekor qildi
    
    completed --> [*]: Reyting va fikr bildirish
    cancelled_by_passenger --> [*]
    cancelled_by_driver --> searching_for_driver: Qayta qidiruvga yoʻnaltirish
    no_driver_available --> [*]
```

---

## 5. Poyga Holatlarining Oldini Olish (Concurrency & Race Condition Prevention)

Taksi agregatorlaridagi eng xavfli muammo — **bir nechta haydovchining bitta buyurtmani bir vaqtda qabul qilishga urinishi (Double-claiming)**.

Buni bartaraf etish uchun:
1. `better-sqlite3`ning tranzaksiya imkoniyatidan (`db.transaction()`) foydalaniladi.
2. Qabul qilish soʻrovi yuborilganda quyidagi atomik yangilanish bajariladi:
   ```sql
   UPDATE rides 
   SET status = 'driver_assigned', driver_id = ?, assigned_at = ? 
   WHERE id = ? AND status = 'searching_for_driver';
   ```
3. Agar `changes === 0` boʻlsa, demak buyurtma allaqachon boshqa haydovchi tomonidan olingan yoki bekor qilingan. Haydovchiga darhol `RIDE_ALREADY_ASSIGNED` xatoligi qaytariladi. Hech qanday chalkashlik yuz bermaydi.

---

## 6. Moliya va Naqd Pul Yozuvlari Butunligi

- **Naqd pul qoidasi:** Yoʻlovchi toʻgʻridan-toʻgʻri haydovchiga pul toʻlaydi.
- **Ajratilgan tushunchalar:**
  1. `totalFareUzs` — Safarning hisoblangan jami narxi.
  2. `cashCollectedByDriverUzs` — Haydovchi qoʻliga olgan naqd pul.
  3. `platformCommissionUzs` — Platformaning hisoblangan xizmat haqi (masalan, 10%).
  4. `driverEarningsUzs` — Haydovchining sof daromadi (`totalFareUzs - platformCommissionUzs`).
  5. `commissionCollectedUzs` — Platforma hisobiga amalda tushgan komissiya (dastlab 0, kelgusida toʻlanganda kiritiladi).
- Har bir yakunlangan safar uchun `financial_ledger` jadvaliga oʻchirilmas yozuv kiritiladi.
