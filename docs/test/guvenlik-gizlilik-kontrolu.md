# Güvenlik ve Gizlilik Kontrol Raporu

İş: P3-20 (#27). Son güncelleme: 29 Aralık 2026.

Bu belge; repo geçmişindeki gizli anahtar, veri tabanı dosyası ve gerçek öğrenci verisi taraması ile API/arayüz rol erişimi kontrollerinin sonuçlarını kaydeder.

## 1. Repo Geçmişi ve Kaynak Kod Taraması (NFR-02, NFR-03)

Tüm git geçmişi (`git log --all`) ve çalışma dizini (`src/`, `prisma/`) taranmıştır:

| Kontrol | Yöntem | Bulgu | Sonuç |
| --- | --- | :---: | --- |
| İzlenen veya geçmişte commit edilmiş `.env` dosyası | `git log --all --name-only -- ".env"` ve `git ls-files ".env"` | 0 | Geçti |
| İzlenen veya geçmişte commit edilmiş SQLite `.db`/`.sqlite` dosyası | `git log --all --name-only -- "*.db" "*.sqlite" "*.sqlite3"` | 0 | Geçti |
| API anahtarı / token sızıntısı (`AIza*`, `ghp_*`, `gho_*`, `sk-*`) | `git log --all -G ...` + CI `gitleaks detect --source .` | 0 | Geçti |
| İstemci tarafına açık gizli değişken (`NEXT_PUBLIC_*KEY/SECRET/TOKEN`) | `src/` taraması + CI kontrolü | 0 | Geçti |
| İstemci bileşenlerinde sunucu sırrı / Prisma kullanımı | `src/components/` içinde `GEMINI_API_KEY`, `veritabani`, `@prisma` taraması | 0 | Geçti |
| Gerçek öğrenci numarası (9–11 hane), TC veya e-posta adresi | `src/` ve `prisma/` regex taraması | 0 | Geçti |
| Örnek verilerin sentetikliği (`prisma/ornek-veri.ts`) | `ornek-ogrenci-*`, `ornek-danisman-*`, `ORN*` kodları doğrulandı | Sentetik | Geçti |
| AI isteği mahremiyeti (`src/lib/ai/girdi.ts`) | Yalnızca `hedef`, `tamamlananDersler`, `alinabilecekDersler`, `planKisitlari` gönderilir; `takmaAd`, `seviye`, notlar ve kalınan dersler gönderilmez | Doğrulandı | Geçti |
| Sunucu hata kayıtları (`src/app/api/planlar/[id]/oneriler/route.ts`) | Yalnızca hata türü ve HTTP kodu loglanır; anahtar, hedef, istem ve yanıt yazılmaz | Doğrulandı | Geçti |

## 2. Rol Erişimi Kontrol Matrisi (AC-10, AC-15, FR-10)

Otomatik testler (`tests/guvenlik-gizlilik.test.ts`, `tests/api.test.ts`, `tests/danisman-degerlendirmesi.test.ts`, `tests/oneri-servisi.test.ts`, `tests/oneri-karari.test.ts`) ile doğrulanan sunucu tarafı rol denetimi:

| Uç Nokta | İşlem | Öğrenci (`x-rol: ogrenci`) | Danışman (`x-rol: danisman`) | Rolsüz İstek | Sonuç |
| --- | --- | :---: | :---: | :---: | --- |
| `/api/dersler` & `/api/dersler/[id]` | `GET` | 200 | 200 | 200 | Geçti |
| `/api/dersler` & `/api/dersler/[id]` | `POST` / `PATCH` / `DELETE` | 403 | 200 / 201 | 403 | Geçti |
| `/api/donemler` & `/api/donemler/[id]` | `GET` | 200 | 200 | 200 | Geçti |
| `/api/donemler` & `/api/donemler/[id]` | `POST` / `PATCH` / `DELETE` | 403 | 200 / 201 | 403 | Geçti |
| `/api/planlar/[id]/degerlendirmeler` | `POST` | 403 | 201 | 403 | Geçti |
| `/api/planlar/[id]/oneriler` | `POST` | 201 / 200 | 403 | 201 / 200 | Geçti |
| `/api/oneri-dersleri/[id]` | `PATCH` | 200 | 403 | 200 | Geçti |

### Arayüz Rol Ayrımı Kontrolü (`#21`)

- `DanismanEkrani.tsx` (`/danisman`) yalnızca `x-rol: danisman` başlığı ile değerlendirme gönderir; öğrencinin derslerini değiştirme eylemi içermez (V-04).
- `OgrenciPanosu.tsx`, `DersSecimiEkrani.tsx` ve `AiOneriEkrani.tsx` yalnızca `x-rol: ogrenci` ile istek gönderir; hiçbir bileşen API anahtarına veya doğrudan veri tabanına erişmez.

## Doğrulama Komutu

```bash
npx vitest run tests/guvenlik-gizlilik.test.ts
```
