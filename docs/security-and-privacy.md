# Xavfsizlik va Maxfiylik Siyosati Hujjati
## Security and Privacy Architecture Specification

**Loyiha:** Oʻzbekiston Mahalliy Taksi Agregator Platformasi (Andijon Sinov Loyihasi)  
**Hujjat kodi:** `docs/security-and-privacy.md`  
**Sana:** 2026-yil noyabr  
**Holati:** Rasmiy xavfsizlik arxitekturasi

---

## 1. Autentifikatsiya va Avtorizatsiya

### 1.1. Rollarga Asoslangan Kirish Nazorati (RBAC)
Tizim 3 ta qatʼiy ajratilgan rolni qoʻllab-quvvatlaydi:
- `passenger`: Yoʻlovchi. Faqat oʻz buyurtmalarini koʻra oladi, boshqa yoʻlovchilar yoki haydovchilar maʼlumotlariga kira olmaydi.
- `driver`: Haydovchi. Faqat oʻziga taklif qilingan yoki biriktirilgan faol safarlarni boshqaradi, oʻz daromadlarini koʻradi. Tasdiqlanmagan (`draft`, `submitted`, `rejected`, `suspended`) haydovchilar buyurtma qabul qila olmaydi.
- `admin`: Tizim maʼmuri. Haydovchilarni tekshirish, xizmat hududlari, tariflar, audit jurnallari va moliyaviy hisobotlarni boshqaradi.

### 1.2. Server Tomonidan Avtorizatsiya Kafolati
- Frontenddagi tugmalarni yashirish yoki koʻrsatish xavfsizlik chorasi hisoblanmaydi.
- Barcha amallar (masalan, safar holatini oʻzgartirish, haydovchini tasdiqlash, narxni oʻzgartirish) backend middleware orqali JWT tokenidagi foydalanuvchi ID va roli bilan tekshiriladi.
- Oddiy foydalanuvchi roʻyxatdan oʻtishda oʻziga `admin` rolini bera olmaydi (validatsiya faqat `passenger` yoki `driver`ga ruxsat beradi).
- Boshlangʻich administrator faqat maxsus server buyrugʻi / seed skripti orqali xavfsiz yaratiladi. Hech qanday ommaviy admin roʻyxatdan oʻtish sahifasi mavjud emas.

---

## 2. Maʼlumotlar Butunligi va Firibgarlikdan Himoya

1. **Buyurtmani oʻgʻirlash (Double-claiming / Ride Hijacking) oldini olish:**
   Haydovchi buyurtmani qabul qilganda tranzaksiyaviy `UPDATE ... WHERE id = ? AND status = 'searching_for_driver'` soʻrovi yuboriladi. Ikkinchi haydovchi xuddi shu buyurtmani qabul qila olmaydi.
2. **Mijoz tomonidan narxni soxtalashtirish (Fare Tampering) taqiqlanadi:**
   Mijoz ilovasi serverga "men 10 000 soʻmga bormoqchiman" deb narx yubora olmaydi. Server faqat chiqish va borish koordinatalarini qabul qiladi, masofani mustaqil tekshiradi va tarif formulasini oʻzi hisoblaydi.
3. **Bitta safarni ikki marta yakunlash yoki ikki marta komissiya hisoblash oldini olish:**
   Safar faqat `in_progress` holatidan `completed` holatiga oʻtishi mumkin. `financial_ledger` jadvalida `ride_id` ustuniga `UNIQUE` cheklovi qoʻyilgan.
4. **Reyting firibgarligi:**
   Yoʻlovchi faqat oʻzi amalga oshirgan va `completed` holatidagi safarga 1 marta baho (1 dan 5 gacha) bera oladi.

---

## 3. Geografik Maʼlumotlar va Maxfiylik (Privacy)

1. **Haydovchi joylashuvining koʻrinishi:**
   Yoʻlovchi faqatgina unga biriktirilgan va faol safarda boʻlgan haydovchining joylashuvini koʻradi. Platformadagi barcha haydovchilarning doimiy koordinatalari jamoatchilikka ochiq berilmaydi.
2. **Joylashuv maʼlumotlarining eskirishi (Staleness):**
   Haydovchi koordinatalari yangilanganda `last_location_update` vaqti qayd etiladi. 5 daqiqadan koʻproq yangilanmagan koordinatalar eskirgan deb hisoblanadi.
3. **Shaxsiy hujjatlar himoyasi:**
   Haydovchilik guvohnomasi va pasport maʼlumotlari ommaviy API orqali uzatilmaydi. Ularni faqat `admin` roli koʻra oladi.
