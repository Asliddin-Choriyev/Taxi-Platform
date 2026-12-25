# Oʻzbekiston Sharoitida Huquqiy va Operatsion Tayyorgarlik Hujjati
## Uzbekistan Operational and Regulatory Readiness Assessment

**Loyiha:** Oʻzbekiston Mahalliy Taksi Agregator Platformasi (Andijon Sinov Loyihasi)  
**Hujjat kodi:** `docs/uzbekistan-operational-readiness.md`  
**Sana:** 2026-yil noyabr  
**Holati:** Tahliliy va meʼyoriy baholash hujjati

---

## 1. Kirish

Dasturiy taʼminotning toʻliq ishlab chiqilishi platformaning Oʻzbekiston yurisdiksiyasida avtomatik ravishda qonuniy faoliyat boshlashiga yetarli emas. Mazkur hujjat Oʻzbekiston Respublikasining amaldagi qonunchiligi asosida mustaqil taksi agregatorlari, yoʻlovchi tashish faoliyati, soliqqa tortish, shaxsga doir maʼlumotlarni himoya qilish va isteʼmolchilar huquqlari boʻyicha talablarni xolisona tahlil qiladi.

---

## 2. Meʼyoriy-Huquqiy Baza va Talablar Tahlili

### 2.1. Oʻzini oʻzi band qilgan haydovchilar maqomi

- **Asosiy hujjat:** Oʻzbekiston Respublikasi Prezidentining 2022-yil 7-iyuldagi PQ-311-sonli qarori ("Avtotransport vositalarini boshqarishda va yoʻlovchi tashishda aholiga qoʻshimcha qulayliklar yaratish toʻgʻrisida").
- **Talab:** 2022-yil 1-sentabrdan boshlab jismoniy shaxslarga 4 tagacha oʻrindiqli yengil avtomobillarda yoʻlovchilarni tashish faoliyatini oʻzini oʻzi band qilgan shaxs sifatida amalga oshirishga ruxsat berilgan.
- **Litsenziya varaqasi:** Haydovchi Davlat xizmatlari markazi yoki Yagona interaktiv davlat xizmatlari portali (my.gov.uz) orqali yillik davlat boji toʻlab, yengil avtomobilda yoʻlovchi tashish litsenziya varaqasini olishi shart.
- **Verifikatsiya:** Platforma haydovchini tasdiqlash jarayonida haydovchining oʻzini oʻzi band qilganlik guvohnomasi va litsenziya varaqasini kiritishini soʻraydi va admin buni tekshiradi.

### 2.2. Avtotransport vositasiga qoʻyiladigan talablar

- **Asosiy hujjat:** Vazirlar Mahkamasining 2021-yil 6-dekabrdagi 738-son qarori va 2011-yil 18-maydagi 139-son qarori ("Yoʻnalishsiz taksilar faoliyatini tartibga solish chora-tadbirlari").
- **Talablar:**
  1. Avtotransport vositasi texnik koʻrikdan oʻtgan boʻlishi.
  2. Avtomobilning tom qismiga toʻq sariq (sariq) rangli "TAXI" foni oʻrnatilishi.
  3. Yon tomonlariga shaxmat kataklari koʻrinishidagi kompozitsiya tushirilishi (yoki belgilangan talablar).
  4. Haydovchining kamida 3 yillik haydovchilik staji.
- **MVP yondashuvi:** MVP bosqichida tizim avtomobil rusumi, davlat raqami, ishlab chiqarilgan yili va texnik pasport maʼlumotlarini yigʻadi va maʼmur koʻrib chiqishiga taqdim etadi.

### 2.3. Soliq qonunchiligi va Naqd pul muomalasi

- **Soliq kodeksi:** Oʻzini oʻzi band qilgan shaxslar yoʻlovchi tashishdan olgan daromadlari boʻyicha jismoniy shaxslardan olinadigan daromad soligʻidan ozod qilingan (ijtimoiy soliqni ixtiyoriy toʻlashadi).
- **Agregator komissiyasi:** Platforma yuridik shaxs (MChJ) sifatida roʻyxatdan oʻtgan taqdirda, haydovchilardan olinadigan xizmat komissiyasi (masalan, 10%) platformaning yalpi tushumi hisoblanadi va aylanmadan olinadigan soliq (4%) yoki foyda soligʻi hamda QQSga tortiladi.
- **Naqd pul:** MVP bosqichida yoʻlovchi toʻgʻridan-toʻgʻri haydovchiga naqd pul toʻlaydi. Platforma naqd pulni qabul qilmaydi, balki faqat hisobini yuritadi (Ledger). Komissiyani haydovchidan undirish (inkassatsiya/yigʻim) operatsion tartibi alohida shartnoma bilan tartibga solinishi zarur.

### 2.4. Shaxsga doir maʼlumotlarni himoya qilish

- **Qonun:** Oʻzbekiston Respublikasining 2019-yil 2-iyuldagi OʻRQ-547-son "Shaxsga doir maʼlumotlar toʻgʻrisida"gi Qonuni.
- **27¹-modda talabi:** Oʻzbekiston fuqarolarining shaxsga doir maʼlumotlari Oʻzbekiston Respublikasi hududida joylashgan serverlarda va maʼlumotlar bazalarida saqlanishi hamda qayta ishlanishi shart.
- **MVP va Pilot yechimi:** Tizim SQLite lokal arxitekturasi orqali istalgan mahalliy maʼlumotlar markaziga (masalan, Uzcloud, Servercore Tashkent, Beeline Cloud UZ) toʻgʻridan-toʻgʻri oʻrnatilishi mumkin. Hech qanday xorijiy xususiy bulut provayderiga qaramlik yoʻq.

### 2.5. Isteʼmolchilar huquqlarini himoya qilish va Narx shaffofligi

- **Qonun:** OʻRQ-221-son "Isteʼmolchilarning huquqlarini himoya qilish toʻgʻrisida"gi Qonun.
- **Talab:** Yoʻlovchi safar boshlanishidan oldin moʻljallangan narx, tarif asoslari, haydovchi ismi va avtomobil davlat raqami haqida toʻliq axborotga ega boʻlishi lozim.
- **Implementatsiya:** Platformada har bir buyurtma oldidan shaffof tarif kalkulyatsiyasi (Boshlangʻich toʻlov + km narxi) koʻrsatiladi va safar yakunida tushunmovchiliklarning oldi olinadi.

---

## 3. Amaliy va Operatsion Savollar Matritsasi

| Yoʻnalish | Huquqiy/Operatsion Holat | MVPdagi Holati | Tijoriy Ishga Tushirish Uchun Zaruriy Qadam |
| :--- | :--- | :--- | :--- |
| **Yuridik shaxs** | MChJ yoki YaTT ochilishi kerak | Dasturiy taʼminot tayyor, konfiguratsiyalanadi | Andijonda MChJ roʻyxatdan oʻtkazish |
| **Haydovchi shartnomasi** | Ommaviy oferta (Public Offer) | Matn shabloni tayyorlanadi | Yuridik ekspertiza va tasdiqlash |
| **Litsenziya tekshiruvi** | Haydovchi litsenziyasi mavjudligi | Admin qoʻlda tekshiradi | Davlat xizmatlari API bilan integratsiya (kelajakda) |
| **Mahalliy server** | Oʻzbekistondagi server talabi | SQLite / Node.js mahalliy serverga tayyor | Mahalliy VPS/Server ijarasi |
| **Naqd komissiya yigʻimi** | Haydovchilar komissiyasini qabul qilish | Balans va qarzdorlik qayd etiladi | Payme/Click agentlik shartnomasi yoki ofis orqali qabul qilish |

---

## 4. Xulosa

Platforma dasturiy jihatdan Oʻzbekiston Respublikasi qonunlariga toʻliq moslashtirilgan arxitekturada qurilgan. Sinov loyihasini (Pilot) yopiq yoki cheklangan rejimda oʻtkazish texnik jihatdan xavfsiz. Ommaviy tijoriy kengaytirishdan avval yuqorida koʻrsatilgan yuridik roʻyxatdan oʻtish jarayonlari yakunlanishi tavsiya etiladi.
