# Arxitektura va Muhandislik Qarorlari Jurnali (ADR)
## Architecture Decision Records — Andijan Taxi Aggregation Platform

**Loyiha:** Oʻzbekiston Mahalliy Taksi Agregator Platformasi (Andijon Sinov Loyihasi)  
**Hujjat kodi:** `docs/decisions.md`  
**Sana:** 2026-yil noyabr  
**Holati:** Rasmiy muhandislik qarorlari

---

### ADR-001: Modulli Monolit Arxitekturasi Tanlovi
- **Kontekst:** Sinov loyihasi (MVP) uchun serverlar soni va xarajatlarni minimal darajada saqlash zarur.
- **Qaror:** Mikroxizmatlar oʻrniga bitta serverda ishlovchi Modulli Monolit (TypeScript, Express) arxitekturasi tanlandi.
- **Natija:** Bitta jarayon, nol kechikish, barcha modullar (Auth, Geo, Pricing, Rides, Finance) mustaqil papkalarda ajratilgan holda yagona maʼlumotlar bazasi ustida ishlaydi.

---

### ADR-002: SQLite 3 (WAL Mode) va Shaxsga Doir Maʼlumotlar Qonuni
- **Kontekst:** OʻRQ-547-sonli Qonunning 27¹-moddasi Oʻzbekiston fuqarolarining shaxsiy maʼlumotlarini respublika hududida saqlashni talab qiladi. Shuningdek, loyihada nol byudjet talabi mavjud.
- **Qaror:** Supabase yoki Firebase oʻrniga lokal SQLite 3 (`better-sqlite3`, WAL mode) tanlandi.
- **Natija:** Maʼlumotlar bazasi 100% lokal `data/taxi.db` faylida saqlanadi, har qanday xorijiy pullik bulutlarga qaramlik yoʻq, tranzaksiyalar toʻliq ACID kafolatiga ega.

---

### ADR-003: OpenStreetMap, Leaflet va Yoʻl Koeffitsiyenti (Calibrated Road Factor)
- **Kontekst:** Google Maps va Mapbox API har oy kredit kartadan toʻlov talab qiladi. Bepul davlat OSRM marshrutlash serveri esa baʼzida tuman joylarida vaqtinchalik javob bermasligi mumkin.
- **Qaror:** Xaritalar uchun Leaflet va OpenStreetMap plitkalari qoʻllandi. Marshrutlashda OSRM APIʼga 1.5 soniyalik cheklov bilan soʻrov yuboriladi; agar u offline boʻlsa, mahalliy kalibrlangan egri-bugrilik faktori (1.30x Haversine masofasi) avtomatik ishga tushadi.
- **Natija:** Dastur hech qachon toʻxtab qolmaydi, marshrut va narx har doim ishonchli hisoblanadi.

---

### ADR-004: Naqd Pul Toʻlov Modeli va Soxta Hamyonlardan Voz Kechish
- **Kontekst:** MVP bosqichida onlayn toʻlov shlyuzlari yoʻq.
- **Qaror:** Hech qanday soxta elektron hamyon (fake wallet) yoki kartadan yechish illyuziyasi yaratilmadi. Toʻlov toʻgʻridan-toʻgʻri yoʻlovchi tomonidan haydovchiga naqd beriladi. Platforma bu toʻlovlarni Moliya Daftari (Financial Ledger)da xolisona qayd etadi.
- **Natija:** Foydalanuvchilarni aldamaydigan, real hayotga toʻliq mos keladigan moliyaviy hisobot.

---

### ADR-005: Buyurtmani Qabul Qilishda Poyga Holatidan Himoya (Double-Claiming Prevention)
- **Kontekst:** Bir nechta haydovchi bitta buyurtmani bir vaqtda qabul qilishga uringanda maʼlumotlar buzilishi mumkin.
- **Qaror:** SQLite tranzaksiyasi doirasida atomik `UPDATE rides SET status = 'driver_assigned', driver_id = ? WHERE id = ? AND status = 'searching_for_driver'` soʻrovi bajariladi. Agar oʻzgarish boʻlmasa, ikkinchi haydovchiga 409 Conflict qaytariladi.
- **Natija:** Bitta buyurtmani faqat birinchi ulgurgan haydovchi oladi.

---

### ADR-006: To‘rtko‘l Toponimik Noaniqligini Boshqarish
- **Kontekst:** To‘rtko‘l nomi Qoraqalpogʻistondagi yirik shahar bilan toʻliq mos keladi.
- **Qaror:** Maʼlumotlar bazasida To‘rtko‘l `pending_verification` va `inactive` holatida saqlanadi. Maʼmur uni Izboskan Toʻrtkoʻli sifatida tekshirib tasdiqlamaguncha, bu hududda reyslar qabul qilinmaydi.
- **Natija:** Xavfsiz geografik boshqaruv.

---

### ADR-007: Tarixiy Tariflarning Butunligi (Pricing Snapshot)
- **Kontekst:** Maʼmur narxlarni oʻzgartirsa, oʻtmishdagi safarlar narxi oʻzgarmasligi lozim.
- **Qaror:** Har bir buyurtma berilgan vaqtda amaldagi toʻliq tarif sozlamasi `pricing_snapshot` JSON shaklida safar yozuviga biriktiriladi.
- **Natija:** Moliyaviy va huquqiy tekshiruvlar (Audit) uchun toʻliq shaffoflik.
