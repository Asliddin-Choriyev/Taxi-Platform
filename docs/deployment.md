# Oʻrnatish va Joylashtirish (Deployment) Qoʻllanmasi
## Deployment Guide — Andijan Taxi Aggregation Platform

**Loyiha:** Oʻzbekiston Mahalliy Taksi Agregator Platformasi (Andijon Sinov Loyihasi)  
**Hujjat kodi:** `docs/deployment.md`  
**Sana:** 2026-yil noyabr  
**Holati:** Rasmiy qoʻllanma

---

## 1. Tizim Talablari

- **Operatsion tizim:** Linux (Ubuntu 22.04 LTS tavsiya etiladi), macOS yoki Windows
- **Node.js:** v20.x yoki v24.x LTS
- **Xotira (RAM):** Kamida 1 GB RAM (kam xarajatli arzon VPS yetarli)
- **Disk:** Kamida 5 GB boʻsh joy (SQLite maʼlumotlar bazasi va loglar uchun)

---

## 2. Lokal Muhitda Ishga Tushirish

### 2.1. Bogʻliqliklarni oʻrnatish
```bash
# Loyiha ildiz papkasida (Root)
npm install
```

### 2.2. Maʼlumotlar bazasini initsializatsiya qilish va dastlabki maʼlumotlarni kiritish (Seed)
```bash
npm run seed
```
Bu buyruq 5 ta asosiy hududni (Poytug, To‘rtko‘l, Logumbek, Paxtaobod, Madaniyat), asosiy tarif parametrlarini va sinov foydalanuvchilarini avtomatik yaratadi.

### 2.3. Rivojlantirish (Development) rejimida ishga tushirish
```bash
# Backend server (port 3001)
npm run dev:backend

# Frontend Vite ilova (port 5173)
npm run dev:frontend
```

Brauzerda `http://localhost:5173` manzilini oching.

### 2.4. Avtomatlashtirilgan testlarni ishga tushirish
```bash
npm run test
```

---

## 3. Ishlab Chiqarish (Production Build)

```bash
# Frontend va Backendni bitta buyruq bilan kompilyatsiya qilish
npm run build
```

- Backend dist papkasi: `backend/dist`
- Frontend statik fayllar: `frontend/dist`

---

## 4. PM2 Orqali Serverda Doimiy Ishlatish (Production Run)

Production serverda ilovani toʻxtovsiz fonda yurgizish uchun PM2 menejeridan foydalanish tavsiya etiladi:

```bash
# PM2 ni oʻrnatish
npm install -g pm2

# Backendni ishga tushirish
cd backend
pm2 start dist/server.js --name "andijon-taxi-api"

# Avtomatik qayta yuklashni sozlash
pm2 startup
pm2 save
```

---

## 5. Nginx Konfiguratsiyasi (Reverse Proxy & SSL)

Frontend statik fayllarini tarqatish va API soʻrovlarini backendga yoʻnaltirish uchun Nginx konfiguratsiya namunasi:

```nginx
server {
    listen 80;
    server_name taxi.andijon.uz;

    # Frontend statik fayllari
    location / {
        root /var/www/taxi/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # Backend REST API
    location /api/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket Real-vaqt xabarlari
    location /ws {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```

---

## 6. Maʼlumotlar Bazasini Zaxiralash (Backup Strategy)

SQLite maʼlumotlar bazasi `data/taxi.db` yagona faylda joylashgan.
Uni xavfsiz zaxiralash uchun har kuni tunda quyidagi skript cron orqali ishga tushiriladi:

```bash
sqlite3 /var/www/taxi/data/taxi.db ".backup /var/backups/taxi_$(date +%Y%m%d).db"
```
Bu buyruq tizim ishlayotgan paytda (onlayn rejimda) hech qanday toʻxtalishsiz butun maʼlumotlar bazasining zaxira nusxasini yaratadi.
