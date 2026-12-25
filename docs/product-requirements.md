# Mahsulot Talablari Hujjati (PRD)
## Product Requirements Document — Local Taxi Aggregation Platform (Andijan Pilot)

**Loyiha:** Oʻzbekiston Mahalliy Taksi Agregator Platformasi (Andijon Sinov Loyihasi)  
**Hujjat kodi:** `docs/product-requirements.md`  
**Sana:** 2026-yil noyabr  
**Holati:** Rasmiy Mahsulot Talablari

---

## 1. Mahsulot Tavsifi va Viziyasi

Mahalliy taksi agregatori — Andijon viloyatining tuman va qishloq hududlarida yoʻlovchilar va mustaqil haydovchilarni oʻzaro bogʻlovchi raqamli bozor (marketplace) platformasidir.
Platforma oʻz taksoparkiga ega emas, balki axborot va texnologik vositachi sifatida xizmat qiladi.

### 1.1. Muammo va Yechim
Qishloq va tuman joylarida aholi taksini telefon qoʻngʻiroqlari yoki norasmiy Telegram guruhlari orqali chaqiradi. Bu quyidagi muammolarni keltirib chiqaradi:
- Aniq manzilni tushuntirish qiyinligi;
- Narxlarning noaniqligi va oʻzboshimchaligi;
- Boʻsh haydovchini topish uzoq vaqt olishi;
- Xavfsizlik va shikoyat mexanizmining yoʻqligi.

**Platforma yechimi:**
- Aniq geografik qamrov doirasida xaritadan nuqtalarni tanlash;
- Shaffof va oldindan maʼlum boʻlgan tarif kalkulyatsiyasi;
- Biriktirilgan haydovchi va avtomobil maʼlumotlarini koʻrish;
- Naqd pulda xavfsiz va aniq hisob-kitob.

---

## 2. Dastlabki 5 Ta Aholi Punkti (Geografik Chegara)

Pilot bosqichida quyidagi 5 ta hudud qatʼiy belgilangan:
1. **Poytugʻ** — Izboskan tumani markazi (Faol, Tasdiqlangan)
2. **To‘rtko‘l** — Izboskan tumani (Toponimik noaniqlik tufayli tasdiqlash kutilmoqda, nofaol)
3. **Logumbek** — Izboskan tumani (Faol, Tasdiqlangan)
4. **Paxtaobod** — Paxtaobod tumani markazi (Faol, Tasdiqlangan)
5. **Madaniyat** — Paxtaobod tumani chegara punkti hududi (Faol, Tasdiqlangan)

---

## 3. Foydalanuvchi Rollari va Imkoniyatlari

### 3.1. Yoʻlovchi (Passenger)
- Telefon raqami va parol orqali roʻyxatdan oʻtish / kirish;
- Xaritada chiqish (A) va borish (B) nuqtalarini belgilash yoki qidirish;
- Xizmat qamrovi tekshiruvini koʻrish;
- Aniq narx hisobini (boshlangʻich narx + km narxi) koʻrish;
- Buyurtma berish va biriktirilgan haydovchini kuzatish;
- Safarni yakunlab, toʻlovni naqd topshirish;
- Haydovchiga 1 dan 5 gacha baho berish va fikr qoldirish;
- Muammo boʻyicha maʼmuriyatga murojaat (Support Ticket) yuborish.

### 3.2. Haydovchi (Driver)
- Oʻzini oʻzi band qilgan haydovchi sifatida roʻyxatdan oʻtish;
- Haydovchilik guvohnomasi va avtomobil maʼlumotlarini (rusumi, rangi, davlat raqami) kiritish;
- Verifikatsiya holatini kuzatish (`draft`, `submitted`, `under_review`, `approved`, `rejected`, `suspended`);
- Faqat maʼmur tasdiqlaganidan keyin Onlayn rejimga oʻtish;
- Yangi buyurtmalarni real-vaqtda qabul qilish (poyga holatisiz, atomik);
- Safar holatini boshqarish ("Yetib keldim", "Safarni boshlash", "Yakunlash");
- Kunlik va umumiy sof daromad hamda platforma komissiyasi hisobini koʻrish.

### 3.3. Maʼmur (Admin)
- Bozor operatsion koʻrsatkichlari tahlili (Dashboard metrics);
- Yangi haydovchilar arizasini koʻrib chiqish, tasdiqlash, rad etish yoki toʻxtatish;
- 5 ta sinov hududini boshqarish (Toʻrtkoʻlni tasdiqlash va faollashtirish);
- Tarif parametrlari (baza narxi, km narxi, minimal toʻlov, komissiya foizi)ni sozlash;
- Moliya daftari (Financial Ledger) boʻyicha hisob-kitob va komissiya solishtirish (Reconcile);
- Foydalanuvchilar shikoyatlarini koʻrib chiqish va rasmiy javob berish;
- Oʻchirilmas audit jurnali (Audit logs) nazorati.
