# Bütünleşik Erken Test Raporu

İş: P3-12 (#16). Son güncelleme: 29 Aralık 2026.

Bu belge; CRUD API uç noktalarının (`#12`), akademik geçmiş ve plan ekranlarının (`#13`) ve deterministik kural motorunun (`#14`) birlikte çalışmasını doğrulayan bütünleşik erken test sonuçlarını kaydeder.

## Test Ortamı ve Komutlar

- **Veri tabanı:** SQLite (`prisma migrate deploy` + `prisma db seed` ile sentetik örnek veri)
- **Sunucu:** Next.js 16.5.3 (`npm run build` + `npx next start -p 3099`)
- **Otomatik doğrulama:** `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`

## 1. CRUD ve API Bütünleşik Sonuçları

| Modül | Uç Nokta | Denenen İşlemler | Sonuç | Doğrulayan Test |
| --- | --- | --- | --- | --- |
| Öğrenci (FR-01) | `/api/ogrenciler`, `/api/ogrenciler/[id]` | Oluşturma, okuma (geçmişle), güncelleme, boş hedef reddi (400), silme | Geçti | `tests/api.test.ts` |
| Ders (FR-02) | `/api/dersler`, `/api/dersler/[id]` | Danışman ile CRUD + ön koşul bağlantısı; öğrenci yalnızca okur (yazmada 403) | Geçti | `tests/api.test.ts` |
| Dönem (FR-02) | `/api/donemler`, `/api/donemler/[id]` | Danışman ile CRUD; öğrenci yalnızca okur (yazmada 403) | Geçti | `tests/api.test.ts` |
| Dönem Planı (FR-04) | `/api/planlar`, `/api/planlar/[id]` | Oluşturma, okuma, ders güncelleme, incelemeye gönderme, onaylı plan değişince `INCELEMEDE` dönüşü, silme | Geçti | `tests/api.test.ts` |

## 2. Kural Motoru Bütünleşik Sonuçları (FR-05)

| Kural | Senaryo | Beklenen | Gözlenen | Sonuç |
| --- | --- | --- | --- | --- |
| K-01 Ön koşul | `ORN103` geçilmeden `ORN202` eklenmesi | `K-01` ihlali, eksik ders koduyla (`ORN103`) | `ORN202 için önce ORN103 dersini geçmelisiniz.` | Geçti |
| K-02 En fazla AKTS | 30 AKTS tam sınır vs 32 AKTS aşım | 30 AKTS temiz; 32 AKTS `K-02` toplam ve sınırla bildirilir | `Plan 32 AKTS; bu dönemin sınırı 30 AKTS.` | Geçti |
| K-03 Ders tekrarı | Geçilmiş `ORN102` eklenmesi / aynı dersin iki kez eklenmesi | `K-03` tekrar ihlali | `ORN102 dersini zaten geçtiniz.` / çift kayıt bildirildi | Geçti |
| K-04 Katalog | AI önerisinde `ORN999` gelmesi | `K-04` ihlali, plana eklenemez (409) | `ORN999 ders kataloğunda yok.` | Geçti |

## 3. Arayüz Ekranları Canlı Bütünleşik Kontrolü (`#13`, `#18`, `#21`)

Canlı Next.js üretim sunucusu (`npx next start -p 3099`) üzerinde tüm sayfalar ve bağlı API'ler doğrulandı:

| Sayfa | HTTP | Doğrulanan İçerik | Sonuç |
| --- | :---: | --- | --- |
| `/` (Öğrenci Panosu) | 200 | Profil formu, tamamlanan ve planlanan ders listeleri, varsayımsal veri uyarısı | Geçti |
| `/ders-secimi` (Ders Seçimi) | 200 | Katalog, filtreler, canlı kural motoru denetimi, kaydet ve incelemeye gönder akışı | Geçti |
| `/oneriler` (AI Önerileri) | 200 | Kapatılamaz "Yapay zekâ tavsiyesi" etiketi, gerekçe/dayanak, kural ihlali engeli, geçmiş | Geçti |
| `/danisman` (Danışman Paneli) | 200 | Plan kuyruğu, kural engeli, resmî onay uyarısı, onay ve yorumlu düzeltme isteği | Geçti |

## 4. Bulunan Hatalar

- **Açık hata sayısı:** 0
- `npm run lint`, `npm run typecheck`, `npm test` ve `npm run build` sıfır hata ile tamamlandı; bütünleşik erken testte yeni issue açılmasını gerektiren bir hata bulunmadı.

