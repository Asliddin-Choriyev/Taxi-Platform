# Mobil Ilova Arxitekturasi va Capacitor Integratsiyasi
## Mobile App Architecture & Capacitor Native Android Specification

**Loyiha:** Oʻzbekiston Mahalliy Taksi Agregator Platformasi (Andijon Sinov Loyihasi)  
**Hujjat kodi:** `docs/mobile-architecture-and-capacitor.md`  
**Sana:** 2026-yil noyabr  
**Holati:** Toʻliq ishlab chiqilgan va integratsiya qilingan

---

## 1. Kirish va Maqsad

Ushbu hujjat Andijon viloyati (Izboskan va Paxtaobod tumanlari) uchun ishlab chiqilgan haqiqiy taksi agregatori mobil ilovasining meʼmoriy tuzilishi, Android platformasiga native oʻrash (wrapper), xarita marshrut chiziqlari (road geometry polylines), taksometr tizimi hamda toza operatsion holatini toʻliq tavsiflaydi.

Platforma oddiy veb-sayt yoki statik sahifa emas, balki:
1. **Capacitor 8 Native Android Wrapper** orqali haqiqiy Android APK/AAB paketiga yigʻiladigan mobil ilova.
2. Mobil telefon ekraniga moslashtirilgan toʻliq ekranli xarita va harakatlanuvchi pastki panel (bottom sheet) arxitekturasi.
3. Haqiqiy koʻcha va burilishlar boʻylab chiziladigan yoʻl chiziqlari (OSRM Road Network Geometry).
4. Haydovchi uchun jonli taksometr (masofa, vaqt, bepul kutish taymeri va real-vaqt hisoblagichi).
5. Soxta (fake) maʼlumotlarsiz, 100% toza va ishonchli operatsion holat.

---

## 2. Mobil Arxitektura Qatlamlari

```mermaid
flowchart TD
    subgraph Native_Android["Native Android Qatlami (Capacitor)"]
        CapCore["@capacitor/core v8"]
        CapAndroid["@capacitor/android v8"]
        Manifest["AndroidManifest.xml\n(GPS, Vibratsiya, Internet, WakeLock)"]
        Gradle["Gradle Build System\n(uz.andijontaxi.app)"]
    end

    subgraph Mobile_UI["Mobil Interfeys Qatlami (React + Tailwind)"]
        Frame["MobileFrame (Smartphone Mockup / Full Responsive)"]
        StatusBar["MobileStatusBar (Jonli soat, 98% batareya, Wi-Fi, 4G)"]
        BottomNav["MobileBottomNav (Safar, Haydovchi, Tarix, Boshqaruv)"]
        BottomSheet["Draggable Bottom Sheet (Manzil, Tariflar, Naqd pul)"]
        TaximeterHUD["Driver Taximeter HUD (Masofa, Vaqt, Hisoblagich)"]
    end

    subgraph Geo_Routing["Geolokatsiya va Marshrutlash"]
        LeafletMap["Leaflet.js + OSM Tiles"]
        OSRM["OSRM Routing Engine (Turn-by-turn road polyline)"]
        Nominatim["Nominatim & Lokal POI Reverse Geocoder"]
    end

    subgraph Backend_Sync["Backend va Real-Vaqt Sinxronizatsiyasi"]
        Express["Express REST API (3001-port)"]
        WebSocket["WebSocket Realtime Bus (/ws)"]
        SQLite[("SQLite 3 (WAL Mode, taxi.db)")]
    end

    Native_Android --> Mobile_UI
    Mobile_UI --> Geo_Routing
    Mobile_UI --> Backend_Sync
    Backend_Sync --> SQLite
```

---

## 3. Capacitor Native Android Konfiguratsiyasi

### 3.1. `capacitor.config.ts`
```typescript
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'uz.andijontaxi.app',
  appName: 'Andijon Taksi',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: true
  },
  android: {
    allowMixedContent: true,
    backgroundColor: '#0f172a'
  }
};

export default config;
```

### 3.2. Android Ruxsatlari (`AndroidManifest.xml`)
Haqiqiy taksi agregatori uchun zarur boʻlgan ruxsatlar `frontend/android/app/src/main/AndroidManifest.xml` faylida toʻliq sozlangan:
- `android.permission.ACCESS_FINE_LOCATION`: Yoʻlovchi va haydovchining aniq GPS koordinatasini aniqlash.
- `android.permission.ACCESS_COARSE_LOCATION`: Taxminiy tarmoq koordinatalari.
- `android.permission.INTERNET`: REST API va WebSocket orqali server bilan aloqa.
- `android.permission.ACCESS_NETWORK_STATE`: Internet uzilishlarini aniqlash va oflayn rejimni boshqarish.
- `android.permission.VIBRATE`: Yangi buyurtma tushganda haptik vibratsiya bildirishnomasi.
- `android.permission.WAKE_LOCK`: Haydovchi taksometri ishlab turganda telefon ekrani oʻchib qolmasligini taʼminlash.

### 3.3. APK Yigʻish (Build Commands)
Android ilovani kompyuterda yoki serverda yigʻish uchun quyidagi buyruqlar ishlatiladi:
```bash
# 1. Frontend loyihasini ishlab chiqarishga yig'ish
cd frontend
npm run build

# 2. Yangilangan web-resurslarni Android loyihasiga nusxalash
npx cap copy android

# 3. Android Studio'da ochish yoki gradlew orqali APK yaratish
npx cap open android
# yoki to'g'ridan-to'g'ri terminalda:
cd android && ./gradlew assembleDebug
```
Natijada `frontend/android/app/build/outputs/apk/debug/app-debug.apk` tayyor Android ilovasi hosil boʻladi.

---

## 4. Xarita va Yoʻl Chiziqlari (Road Polyline Engine)

Avvalgi oddiy tekis chiziq (haversine toʻgʻri chizigʻi) oʻrniga haqiqiy taksi agregatorlaridagi kabi **koʻcha burilishlari boʻylab oʻtuvchi haqiqiy yoʻl chizigʻi** ishlab chiqildi:

1. **OSRM Integratsiyasi (`backend/src/utils/geo.ts`):**
   - Server har ikkala nuqta orasidagi masofani hisoblashda `http://router.project-osrm.org/route/v1/driving/lng1,lat1;lng2,lat2?overview=full&geometries=geojson` manziliga soʻrov yuboradi.
   - OSRM natijasidan `routes[0].geometry.coordinates` massivi ajratib olinadi (masalan, Poytugʻdan Paxtaobodgacha boʻlgan 25.2 km masofa uchun 256 ta aniq koʻcha burilish nuqtalari).
2. **2 Qatlamli Koʻrgazmali Chiziq (`frontend/src/components/InteractiveMap.tsx`):**
   - **Tashqi qatlam (Glow outline):** `#1e40af`, qalinligi 8px, shaffofligi 0.5 — chiziqni xaritada yaqqol koʻrsatadi.
   - **Ichki qatlam (Core line):** `#3b82f6`, qalinligi 5px, shaffofligi 0.95 — asosiy marshrut chizigʻi.
3. **Jonli Marshrut Koʻrsatkichi (Route Badge):**
   - Xaritaning yuqori qismida suzuvchi marshrut kartochkasi: `Yoʻl: 25.22 km (~28 daqiqa)`.
4. **Teskari Geokodlash (Reverse Geocoding):**
   - Yoʻlovchi xaritani bosganda yoki pinni surtganda, `GET /api/geo/reverse?lat=...&lng=...` koordinatani inson tushunadigan manzilga (masalan: `Poytugʻ markazi, Izboskan`) aylantiradi.

---

## 5. Haqiqiy Taksi Foydalanuvchi Tajribasi (Mobile UX)

### 5.1. Yoʻlovchi Ekrani (`PassengerMobileView.tsx`)
- **Fullscreen Xarita:** Ekran toʻliq xarita bilan band boʻlib, foydalanuvchi qulay harakatlana oladi.
- **Collapsible Bottom Sheet:** Manzil kiritish, tezkor tuman tugmalari (Paxtaobod, Poytugʻ, Madaniyat).
- **Tariflar Karuseli:**
  - `Ekonom`: 1.0x koeffitsiyent, tejamkor safar (boshlangʻich 5,000 soʻm).
  - `Komfort`: 1.3x koeffitsiyent, qulay avtomobil (boshlangʻich 7,000 soʻm).
  - `Yuk`: 1.6x koeffitsiyent, yuk tashish sigʻimi (boshlangʻich 12,000 soʻm).
- **Naqd Pul Qaytimi Eslatmasi:** Haydovchi uchun qaytim tayyorlash belgisi (masalan, "50 000 soʻmdan qaytim kerak").
- **Haydovchi Tayinlanganda:** Haydovchining ismi, Oʻzbekiston davlat raqami belgisi (`60 | A 777 BA`), mashina rusumi va 3 daqiqalik bepul kutish taymeri.
- **Kvitansiya va Baholash:** Safar yakunlangach, rasmiy naqd toʻlov kvitansiyasi va 5 yulduzli baholash modali.

### 5.2. Haydovchi Ekrani (`DriverMobileView.tsx`)
- **Smena Kaliti:** "Oflayn" / "Onlayn" rejimini bitta bosish bilan almashtirish.
- **Smena Koʻrsatkichlari HUD:** Bugungi daromad, tugallangan safarlar soni va platforma komissiyasi qarzdorligi.
- **Yangi Buyurtma Radiali:** 15 soniyalik animatsiyali audio-chime bilan keluvchi taklif oynasi (qabul qilish yoki rad etish).
- **Jonli Taksometr HUD:**
  - Safar vaqti taymeri (MM:SS).
  - Bosib oʻtilgan masofa (km).
  - Joriy toʻlov summasi (soʻm).
- **Hayotiy Sikl Tugmalari:**
  1. `Yetib keldim` (Manzildaman).
  2. `Safarni boshlash` (Yoʻlovchi mashinaga oʻtirdi).
  3. `Safarni yakunlash` (Manzilga yetib kelindi).
- **Naqd Pul Qabul Qilish:** Aniq soʻm koʻrsatilgan va kassa daftariga yoziladigan tasdiqlash dialogi.

---

## 6. Soxta Maʼlumotlarsiz Operatsion Holat (Zero Fake Data)

Platformaning barcha soxta yoki namoyish uchun qoʻyilgan maʼlumotlari toʻliq tozalangan:
- `rides` jadvalida hech qanday sinov buyurtmalari yoʻq — yangi buyurtmalar faqat yoʻlovchi tugmani bosganda hosil boʻladi.
- `financial_ledger` jadvalida hech qanday soxta yozuvlar yoʻq — yozuv faqat haydovchi naqd pul olganini tasdiqlaganida yaratiladi.
- Haydovchi balansi va qarzi toʻliq real operatsiyalarga asoslanadi.
- Toʻrtkoʻl hududi Oʻzbekiston hududiy yaxlitligi va noaniqligini oldini olish uchun administrativ tasdiqlanmaguncha qatʼiy `pending_verification` holatida qoladi.

---

## 7. Xulosa

Andijon taksi agregatori oddiy veb-shablondan toʻlaqonli, avtonom, Android platformasida ishlashga tayyor native mobil ilovaga aylantirildi. Barcha geografik, moliyaviy va hayotiy sikl jarayonlari sinovdan oʻtgan va real pilotga toʻliq tayyor.
