# Sifat Kafolati va Sinov Hisoboti (QA Report)
## Quality Assurance and Automated Testing Report

**Loyiha:** Oʻzbekiston Mahalliy Taksi Agregator Platformasi (Andijon Sinov Loyihasi)  
**Hujjat kodi:** `docs/quality-assurance-report.md`  
**Sana:** 2026-yil noyabr  
**Holati:** Rasmiy QA natijalari

---

## 1. Sinovlar Xulosasi

| Sinov Toifasi | Rejalashtirilgan | Bajarildi | Muvaffaqiyatli | Muvaffaqiyatsiz | Oʻtish Foizi |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Geografik birlik testlari (Geo Unit)** | 4 | 4 | 4 | 0 | 100% |
| **Tarif va kalkulyatsiya testlari (Pricing Unit)** | 3 | 3 | 3 | 0 | 100% |
| **API integratsion testlari (E2E Integration)** | 16 | 16 | 16 | 0 | 100% |
| **JAMI** | **23** | **23** | **23** | **0** | **100%** |

---

## 2. Bajarilgan Testlar Tafsiloti

### 2.1. Geografik Qamrov va Verifikatsiya Testlari (`geography.test.ts`)
- `✓ should accurately calculate distance between Poytug and Paxtaobod`:
  Poytugʻ markazi (`40.8977° N, 72.2449° E`) va Paxtaobod markazi (`40.9283° N, 72.4992° E`) oʻrtasidagi tekis masofa ~21-22 km ekanligi tasdiqlandi.
- `✓ should verify all 5 initial target localities are present in the database`:
  Barcha 5 ta talab qilingan hudud (`poytug`, `tortkol`, `logumbek`, `paxtaobod`, `madaniyat`) maʼlumotlar bazasida mavjudligi tekshirildi.
- `✓ should ensure To‘rtko‘l is flagged as pending_verification and inactive by default`:
  To‘rtko‘l hududi Qoraqalpogʻistondagi shahar bilan chalkashmaslik uchun boshlangʻich holatda `pending_verification` va `inactive` holatda ekanligi va toponimik noaniqlik izohi mavjudligi tasdiqlandi.
- `✓ should correctly identify points inside and outside Poytug service area`:
  Poytugʻ radiusidagi nuqta qabul qilindi, Toshkent koordinatasi (`41.2995, 69.2401`) esa qatʼiy rad etildi.

### 2.2. Tarif Dvigateli Testlari (`pricing.test.ts`)
- `✓ should enforce minimum fare when calculated distance fare is lower`:
  1 km qisqa masofa uchun hisoblangan 7 000 soʻm oʻrniga minimal tarif (8 000 soʻm) qoʻllandi.
- `✓ should accurately calculate fare for longer distance and round up to 500 UZS step`:
  5.3 km masofa uchun 15 600 soʻm oʻrniga naqd toʻlov uchun 16 000 soʻmga (500 soʻm qadami bilan) yaxlitlandi. 1 600 soʻm komissiya va 14 400 soʻm haydovchi daromadi toʻgʻri hisoblandi.
- `✓ should calculate inter-district ride fare (e.g. Poytug to Paxtaobod ~ 23 km)`:
  23 km qatnov uchun 51 000 soʻm toʻlov, 5 100 soʻm (10%) platforma komissiyasi va 45 900 soʻm haydovchi daromadi aniq chiqdi.

### 2.3. End-to-End API Integratsion Testlari (`api.test.ts`)
- `✓ GET /api/health`: Server holati "ok".
- `✓ POST /api/auth/login`: Admin, Haydovchi va Yoʻlovchi rollari boʻyicha kirish va JWT tokenlar yaratilishi.
- `✓ POST /api/geo/validate-coverage`:
  - Toshkent koordinatasi `PICKUP_OUTSIDE_COVERAGE` xatosi bilan toʻxtatildi.
  - Poytugʻdan Paxtaobodga buyurtma toʻliq ruxsat etildi.
- `✓ POST /api/rides`: Yoʻlovchi buyurtma berdi, holat `searching_for_driver` boʻldi.
- `✓ GET /api/rides/available`: Onlayn tasdiqlangan haydovchi buyurtmani koʻrdi.
- `✓ POST /api/rides/:id/accept (Atomic Race-Condition Check)`:
  - Haydovchi buyurtmani atomik tranzaksiya bilan qabul qildi (`driver_assigned`).
  - Xuddi shu buyurtmani ikkinchi marta qabul qilishga urinish `409 Conflict (RIDE_ALREADY_ASSIGNED)` qaytardi.
- `✓ POST /api/rides/:id/arrive`: Haydovchi "Yetib keldim" deb belgiladi (`driver_arrived`).
- `✓ POST /api/rides/:id/start`: Safar boshlandi (`in_progress`).
- `✓ POST /api/rides/:id/complete`:
  - Safar yakunlandi (`completed`), naqd toʻlov qayd etildi (`collected_by_driver`).
  - Moliya daftari (`financial_ledger`) jadvaliga avtomatik yozuv kiritildi.
- `✓ POST /api/rides/:id/rate`: Yoʻlovchi 5 yulduzli baho berdi, haydovchi oʻrtacha reytingi qayta hisoblandi.
- `✓ GET /api/finance/ledger`: Moliya daftari toʻgʻri naqd summa va hisoblangan komissiyani qaytardi.
- `✓ GET /api/admin/metrics`: Dashboard haqiqiy koʻrsatkichlarni aks ettirdi.

---

## 3. Xavfsizlik va Tranzaksiyalar Natijalari

1. **Ruxsatsiz kirishdan himoya:**
   Oddiy yoʻlovchi yoki autentifikatsiyadan oʻtmagan shaxs admin yoki haydovchi amallarini bajara olmaydi (401 / 403 status kodlari).
2. **Tasdiqlanmagan haydovchi blokirovkasi:**
   `submitted`, `rejected` yoki `suspended` haydovchilar Onlayn rejimga oʻta olmaydi (`DRIVER_NOT_APPROVED`).
3. **Poyga holati (Race conditions):**
   Bir vaqtda bir nechta haydovchi bitta buyurtmani talashganda, faqat bittasiga beriladi, qolganlariga zudlik bilan xatolik qaytariladi.
4. **Tasdiqlanmagan hududni himoyalash:**
   Admin tekshiruvidan oʻtmagan hudud (Toʻrtkoʻl) tasodifan xizmatga tushib ketmaydi.
