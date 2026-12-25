# Narxlar va Moliya Modeli Hujjati
## Pricing Engine and Financial Accounting Specification

**Loyiha:** Oʻzbekiston Mahalliy Taksi Agregator Platformasi (Andijon Sinov Loyihasi)  
**Hujjat kodi:** `docs/pricing-and-financial-model.md`  
**Sana:** 2026-yil noyabr  
**Holati:** Rasmiy hisob-kitob modeli

---

## 1. Zero-Budget Naqd Pul Siyosati (Cash-Only Policy)

Boshlangʻich sinov loyihasi (MVP) uchun:
- **Hech qanday onlayn toʻlov shlyuzlari (Payme, Click, Uzum) ulanmagan.**
- **Hech qanday soxta onlayn toʻlov simulyatsiyasi yoki "raqamli hamyon" (fake wallet) yaratilmaydi.**
- Yoʻlovchi safar yakunida belgilangan narxni **toʻgʻridan-toʻgʻri haydovchiga naqd pul shaklida** toʻlaydi.
- Platforma pul oqimiga bevosita teginmaydi, balki operatsion va moliyaviy hisob-kitob daftari (Financial Ledger) vazifasini bajaradi.

---

## 2. Dinamik va Moslashuvchan Tarif Dvigateli (Pricing Engine)

Platformaning barcha tijoriy parametrlari dastur manba kodida (hardcoded) yozilmagan. Ular maʼmurlar tomonidan Admin panel orqali oʻzgartirilishi mumkin.

### 2.1. Standart Boshlangʻich Parametrlar (Andijon Sinov Hududi Uchun)

- **Boshlangʻich narx (`baseFareUzs`):** `5 000` soʻm (chiqish toʻlovi).
- **1 kilometr narxi (`pricePerKmUzs`):** `2 000` soʻm / km.
- **Minimal safar narxi (`minimumFareUzs`):** `8 000` soʻm.
- **Kutish daqiqasi narxi (`waitingPricePerMinuteUzs`):** `500` soʻm / daqiqa (5 daqiqagacha kutish bepul).
- **Platforma komissiyasi (`commissionPercent`):** `10.0` % (konfiguratsiyalanadi).

### 2.2. Narxni Hisoblash Formulalari

1. **Yoʻl masofasi boʻyicha hisob:**
   $$\text{distanceFare} = \text{distanceKm} \times \text{pricePerKmUzs}$$

2. **Dastlabki safar narxi:**
   $$\text{calculatedFare} = \text{baseFareUzs} + \text{distanceFare}$$

3. **Minimal narx filtri:**
   $$\text{estimatedFare} = \max(\text{calculatedFare}, \text{minimumFareUzs})$$

4. **Yaxlitlash qoidasi:**
   Barcha narxlar yoʻlovchi va haydovchi oʻrtasida naqd pul hisob-kitobini osonlashtirish uchun **500 soʻmgacha yaxlitlanadi**:
   $$\text{finalFare} = \lceil \text{estimatedFare} / 500 \rceil \times 500$$

5. **Platforma komissiyasi hisobi:**
   $$\text{platformCommission} = \text{finalFare} \times \left(\frac{\text{commissionPercent}}{100}\right)$$

6. **Haydovchi sof daromadi:**
   $$\text{driverEarnings} = \text{finalFare} - \text{platformCommission}$$

---

## 3. Moliyaviy Tushunchalarning Qatʼiy Farqlanishi

Tizimda quyidagi 5 ta moliyaviy koʻrsatkich bir-biridan mutlaqo mustaqil yuritiladi:

1. **`totalFareUzs` (Jami safar narxi):** Yoʻlovchining safar uchun toʻlashi shart boʻlgan qiymati.
2. **`cashCollectedByDriverUzs` (Haydovchi olgan naqd pul):** Yoʻlovchi tomonidan haydovchiga berilgan real naqd pul.
3. **`driverEarningsUzs` (Haydovchi daromadi):** Safar yakunida haydovchida qolishi kerak boʻlgan sof tushum.
4. **`platformCommissionUzs` (Hisoblangan komissiya):** Platformaning xizmat koʻrsatgani uchun hisoblangan haqqi.
5. **`commissionCollectedUzs` (Amalda yigʻilgan komissiya):** Haydovchi tomonidan platformaga amalda toʻlangan komissiya.

> [!IMPORTANT]
> **Hisoblangan komissiya amalda olingan daromad deb hisoblanmaydi!**
> Komissiya faqat haydovchi uni platformaga topshirgandan (inkassatsiya/hisob-kitob qilingandan) keyingina `collected` deb belgilanadi. Ungacha u `pending_collection` (yigʻilishi kutilayotgan qarz) sifatida haydovchi balansida qayd etiladi.

---

## 4. Tariflarning Tarixiy Butunligi (Pricing Snapshot)

Agar maʼmur yangi narx yoki komissiya foizini oʻzgartirsa, bu faqatgina **yangi** buyurtmalarga taʼsir qiladi.
Har bir safar buyurtma qilingan paytda amaldagi toʻliq tarif parametrlarining `pricing_snapshot` (JSON nusxasi) bevosita `rides` jadvaliga saqlanadi.
Shu sababli, 6 oy avval 5 000 soʻmdan boshlangan safar bugungi yangi tariflar bilan qayta hisoblanib ketmaydi va doimiy tekshirish imkoniyati (Auditability) saqlanadi.
