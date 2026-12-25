# Geografik Hududlar va Xizmat Qamrovi Hujjati
## Geography and Service Areas Specification — Andijan Pilot

**Loyiha:** Oʻzbekiston Mahalliy Taksi Agregator Platformasi (Andijon Sinov Loyihasi)  
**Hujjat kodi:** `docs/geography-and-service-areas.md`  
**Sana:** 2026-yil noyabr  
**Holati:** Rasmiy tekshiruv va arxitektura hujjati

---

## 1. Kirish va Maqsad

Ushbu hujjat Andijon viloyatining belgilangan hududlari uchun taksi agregatsiyasi xizmatining geografik asoslarini, dastlabki 5 ta hududning rasmiy tekshiruv (geografik verifikatsiya) natijalarini, yuzaga kelishi mumkin boʻlgan toponimik noaniqliklarni (ambiguity) va xizmat qamrovi boshqaruv tizimini belgilaydi.

Platforma butun Oʻzbekiston boʻyicha qamrovni eʼlon qilmaydi. Xizmat faqatgina maʼmuriy va geografik jihatdan toʻliq tasdiqlangan va platforma maʼmuri (Admin) tomonidan faollashtirilgan xizmat hududlarida (Service Areas) koʻrsatiladi.

---

## 2. Boshlangʻich 5 Ta Aholi Punkti Geografik Tahlili

Buyurtmachi tomonidan taqdim etilgan 5 ta birlamchi hudud:
1. **Poytug**
2. **To‘rtko‘l**
3. **Logumbek**
4. **Paxtaobod**
5. **Madaniyat**

Quyida har bir aholi punkti boʻyicha oʻtkazilgan chuqur geografik tahlil va dalillar keltirilgan.

---

### 2.1. Poytugʻ (Paytug)

| Parametr | Qiymat |
| :--- | :--- |
| **Asl nomi (soʻrovdagi):** | Poytug |
| **Rasmiy nomi:** | Poytugʻ shahri (ruscha: Пайтуг) |
| **Mamlakat:** | Oʻzbekiston Respublikasi |
| **Viloyat:** | Andijon viloyati |
| **Tuman:** | Izboskan tumani (maʼmuriy markazi) |
| **Markaz koordinatalari:** | Kenglik: `40.8977° N` (40°53′52″ N), Uzunlik: `72.2449° E` (72°14′42″ E) |
| **Boshlangʻich radius:** | 4 000 metr (4 km) |
| **Geografik maqomi:** | Shahar (1980-yildan shahar maqomida) |
| **Andijon sinov hududiga tegishliligi:** | Ha, toʻliq tegishli (Andijon shahridan ~14 km shimoli-gʻarbda) |
| **Verifikatsiya holati:** | **VERIFIED (Tasdiqlangan)** |
| **Xizmat operatsion holati:** | **ACTIVE (Faol)** |
| **Toponimik noaniqlik (Ambiguity):** | Yoʻq. Izboskan tumanining yagona va rasmiy markazi. |
| **Asoslovchi manbalar:** | Oʻzbekiston Respublikasi Maʼmuriy-hududiy tuzilmalari davlat reestri, OʻzME, OpenStreetMap (OSM Node/Relation). |

---

### 2.2. To‘rtko‘l (Toʻrtkoʻl shaharchasi vs Qoraqalpogʻiston Toʻrtkoʻl shahri)

> [!WARNING]
> **DIQQAT: YUQORI DARAJADAGI TOPONIMIK NOANIQLIK (HIGH AMBIGUITY FLAG)**
> Ushbu nom boʻyicha adashish xavfi juda yuqori boʻlganligi sababli, tizim uni avtomatik faollashtirmaydi!

| Parametr | Qiymat |
| :--- | :--- |
| **Asl nomi (soʻrovdagi):** | To‘rtko‘l |
| **Rasmiy nomi:** | Toʻrtkoʻl shaharchasi / Toʻrtkoʻl MFY |
| **Mamlakat:** | Oʻzbekiston Respublikasi |
| **Viloyat:** | Andijon viloyati |
| **Tuman:** | Izboskan tumani |
| **Markaz koordinatalari (Izboskan):** | Kenglik: `40.8825° N` (40°52′57″ N), Uzunlik: `72.1957° E` (72°11′45″ E) |
| **Boshlangʻich radius:** | 3 000 metr (3 km) |
| **Geografik maqomi:** | Shaharcha (2009-yil Vazirlar Mahkamasining 68-son qarori bilan shaharcha maqomi berilgan) |
| **Toponimik noaniqlik sababi:** | Oʻzbekistonda eng mashhur va yirik "Toʻrtkoʻl" — Qoraqalpogʻiston Respublikasidagi shahar va tuman markazidir (Kenglik: 41.55° N, Uzunlik: 61.00° E). |
| **Andijon sinov hududiga tegishliligi:** | Ha, Izboskan tumanida Toʻrtkoʻl shaharchasi mavjud boʻlib, u Poytugʻ va Logʻumbek bilan chegaradosh. |
| **Verifikatsiya holati:** | **PENDING_VERIFICATION (Tasdiqlash kutilmoqda)** |
| **Xizmat operatsion holati:** | **INACTIVE (Nofaol — tasdiqlangunga qadar buyurtmalar qabul qilinmaydi)** |
| **Yechim va Koʻrsatma:** | Tizim maʼmuri admin panel orqali Izboskan tumanidagi Toʻrtkoʻl koordinatalarini koʻrib chiqib, aynan shu hudud ekanligini tasdiqlaganidan keyingina xizmat faollashtirilishi mumkin. |
| **Asoslovchi manbalar:** | Vazirlar Mahkamasining 2009-yil 13-martdagi 68-son qarori, Izboskan tumani xaritasi. |

---

### 2.3. Logumbek (Lugʻumbek / Loʻgʻumbek)

| Parametr | Qiymat |
| :--- | :--- |
| **Asl nomi (soʻrovdagi):** | Logumbek |
| **Rasmiy nomi:** | Lugʻumbek qishlogʻi (shuningdek Loʻgʻumbek MFY) |
| **Mamlakat:** | Oʻzbekiston Respublikasi |
| **Viloyat:** | Andijon viloyati |
| **Tuman:** | Izboskan tumani |
| **Markaz koordinatalari:** | Kenglik: `40.9822° N` (40°58′56″ N), Uzunlik: `72.2192° E` (72°13′09″ E) |
| **Boshlangʻich radius:** | 3 500 metr (3.5 km) |
| **Geografik maqomi:** | Qishloq / Mahalla fuqarolar yigʻini (MFY). Hududda arxeologik yodgorlik "Logʻumbektepa" mavjud. |
| **Andijon sinov hududiga tegishliligi:** | Ha, Izboskan tumanining shimoliy qismida joylashgan. |
| **Verifikatsiya holati:** | **VERIFIED (Tasdiqlangan)** |
| **Xizmat operatsion holati:** | **ACTIVE (Faol)** |
| **Toponimik noaniqlik (Ambiguity):** | Past. Faqat imlodagi farqlar kuzatiladi (Logumbek / Lugʻumbek / Loʻgʻumbek). |
| **Asoslovchi manbalar:** | OʻzME toponimika boʻlimi, Andijon viloyati geodeziya xaritalari, OSM qishloq nuqtasi. |

---

### 2.4. Paxtaobod (Pakhtaabad)

| Parametr | Qiymat |
| :--- | :--- |
| **Asl nomi (soʻrovdagi):** | Paxtaobod |
| **Rasmiy nomi:** | Paxtaobod shahri (ruscha: Пахтаабад) |
| **Mamlakat:** | Oʻzbekiston Respublikasi |
| **Viloyat:** | Andijon viloyati |
| **Tuman:** | Paxtaobod tumani (maʼmuriy markazi) |
| **Markaz koordinatalari:** | Kenglik: `40.9283° N` (40°55′42″ N), Uzunlik: `72.4992° E` (72°29′57″ E) |
| **Boshlangʻich radius:** | 5 000 metr (5 km) |
| **Geografik maqomi:** | Shahar (1975-yildan shahar maqomida; tarixiy nomi: Qoʻqonqishloq) |
| **Andijon sinov hududiga tegishliligi:** | Ha, toʻliq tegishli (Andijon shahridan ~25 km shimoli-sharqda, Qora Daryo havzasida) |
| **Verifikatsiya holati:** | **VERIFIED (Tasdiqlangan)** |
| **Xizmat operatsion holati:** | **ACTIVE (Faol)** |
| **Toponimik noaniqlik (Ambiguity):** | Yoʻq. Paxtaobod tumanining asosiy shahar markazi. |
| **Asoslovchi manbalar:** | Oʻzbekiston Maʼmuriy-hududiy tuzilmalari reestri, Tentaksoy temir yoʻl stansiyasi hududi, OSM. |

---

### 2.5. Madaniyat (Paxtaobod tumani, Madaniyat chegara posti)

| Parametr | Qiymat |
| :--- | :--- |
| **Asl nomi (soʻrovdagi):** | Madaniyat |
| **Rasmiy nomi:** | Madaniyat shaharchasi / Toshqoʻrgʻon MFY / Madaniyat chegara posti |
| **Mamlakat:** | Oʻzbekiston Respublikasi |
| **Viloyat:** | Andijon viloyati |
| **Tuman:** | Paxtaobod tumani |
| **Markaz koordinatalari:** | Kenglik: `40.9240° N`, Uzunlik: `72.4704° E` (chegara bojxona posti zonasi: ~41.0416° N, 72.3444° E) |
| **Boshlangʻich radius:** | 3 500 metr (3.5 km) |
| **Geografik maqomi:** | Shaharcha / chegara oʻtkazish punkti / sanatoriy zonasi (Madaniyat sihatgohi) |
| **Andijon sinov hududiga tegishliligi:** | Ha, Paxtaobod tumanida Qirgʻiziston (Jalolobod viloyati) bilan chegaradosh hudud. |
| **Toponimik noaniqlik sababi:** | Andijon viloyatining Qoʻrgʻontepa tumanida ham "Madaniyat" qishlogʻi bor, shuningdek Andijon shahrida "Madaniyat MFY" mavjud. |
| **Verifikatsiya holati:** | **VERIFIED (Tasdiqlangan — Paxtaobod Madaniyat chegara zonasi sifatida)** |
| **Xizmat operatsion holati:** | **ACTIVE (Faol)** |
| **Yechim va Koʻrsatma:** | Tizimda aniq belgilangan: "Madaniyat (Paxtaobod tumani, chegara bojxona posti hududi)". Qoʻrgʻontepadagi Madaniyat bilan chalkashtirilmaydi. |
| **Asoslovchi manbalar:** | Oʻzbekiston Davlat Bojxona Qoʻmitasi maʼlumotlari ("Madaniyat" chegara bojxona posti), OʻzME. |

---

## 3. Hududlararo Klaster va Yoʻnalishlar

Ushbu 5 ta hudud Andijon viloyatining shimoliy qismida yagona transport koridorini tashkil etadi:
- **Poytugʻ — Toʻrtkoʻl:** ~7–8 km
- **Poytugʻ — Logʻumbek:** ~10 km
- **Poytugʻ — Paxtaobod:** ~22–24 km
- **Paxtaobod — Madaniyat:** ~5–7 km

Bu hududlar bir-biri bilan faol qatnovga ega boʻlib, aholi qishloq xoʻjaligi, bozorlar (Poytugʻ dehqon bozori, Paxtaobod bozori) va Qirgʻiziston chegara oʻtkazish punkti orqali doimiy taksi xizmatiga ehtiyoj sezadi.

---

## 4. Xizmat Qamrovi Arxitekturasi (Service Area Engine)

### 4.1. Maʼlumotlar modeli
Har bir xizmat hududi maʼlumotlar bazasida mustaqil obyekt sifatida saqlanadi:
- `id`: Unikal identifikator (masalan, `area_poytug`)
- `code`: Qisqa kod (`poytug`, `tortkol`, `logumbek`, `paxtaobod`, `madaniyat`)
- `nameUz`, `nameRu`, `nameEn`: Koʻp tilli nomlar
- `country`: "Oʻzbekiston"
- `region`: "Andijon viloyati"
- `district`: Tuman nomi ("Izboskan tumani" / "Paxtaobod tumani")
- `centerLat`, `centerLng`: Markaziy nuqta
- `radiusMeters`: Xizmat koʻrsatish radiusi (metrda)
- `verificationStatus`: `verified` | `pending_verification` | `rejected`
- `operationalStatus`: `active` | `inactive` | `temporarily_disabled` | `permanently_disabled`
- `ambiguityNotes`: Toponimik eslatmalar
- `pricingConfigId`: Ushbu hudud uchun maxsus yoki umumiy tarif kodi

### 4.2. Xizmat hududini tekshirish qoidalari (Validation Rules)

1. **Chiqish nuqtasi (Pickup Validation):**
   - Yoʻlovchi xaritada tanlagan chiqish nuqtasi kamida bitta `verified` VA `active` holatidagi xizmat hududi radiusi ichida boʻlishi shart.
   - Agar chiqish nuqtasi faol xizmat hududidan tashqarida boʻlsa: `PICKUP_OUTSIDE_COVERAGE` xatoligi qaytariladi.

2. **Borish manzili (Destination Validation):**
   - Borish manzili ham faol yoki ruxsat etilgan xizmat hududida boʻlishi shart.
   - Agar tashqarida boʻlsa: `DESTINATION_OUTSIDE_COVERAGE` xatoligi qaytariladi.

3. **Tasdiqlanmagan hududlar himoyasi:**
   - Agar hudud `pending_verification` (masalan, Toʻrtkoʻl) holatida boʻlsa, u xaritada "Tekshiruv kutilmoqda" belgisi bilan koʻrsatiladi, ammo buyurtma berish taqiqlanadi (`SERVICE_AREA_PENDING_VERIFICATION`).
   - Admin tasdiqlamaguncha ushbu hududda birorta ham reys boshlanishi mumkin emas.

4. **Haydovchilar muvofiqligi (Driver Eligibility):**
   - Haydovchi roʻyxatdan oʻtganda oʻzining asosiy xizmat hududiga biriktiriladi yoki faol hududlar boʻyicha qatnovga ruxsat oladi.
   - Nofaol hududdagi haydovchilarga buyurtma yoʻnaltirilmaydi.

---

## 5. Xulosa va Maʼmuriy Tavsiyalar

1. **Poytugʻ, Paxtaobod, Logʻumbek** toʻliq tasdiqlandi va sinov tizimida boshlangʻich faol rejimga kiritildi.
2. **Madaniyat** chegara zonasi sifatida tasdiqlandi va sinov rejimiga kiritildi.
3. **Toʻrtkoʻl** Qoraqalpogʻistondagi Toʻrtkoʻl bilan adashmaslik uchun tizimda `pending_verification` maqomida qoldirildi. Administrator uni Andijon Izboskan Toʻrtkoʻli sifatida koʻrib chiqib, qoʻlda faollashtirishi belgilandi.
4. Tizim Oʻzbekistonning boshqa hududlarini qamrab olmaydi va yolgʻon maʼlumot taqdim etmaydi.
