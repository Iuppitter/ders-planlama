# Uçtan Uca Kabul Testleri Raporu

İş: P3-19 (#25). Son güncelleme: 29 Aralık 2026.

Bu belge; teknik şartnameden gelen **AC-01..AC-08**, ekibin eklediği **AC-09..AC-17** ve tam **danışman değerlendirme akışının** uçtan uca doğrulama sonuçlarını ve açık kritik hata listesini içerir.

## Doğrulama Özeti

- **Otomatik testler:** `tests/kabul-testleri.test.ts` ve tüm proje test paketi (`npm test`) geçti.
- **Canlı uygulama kontrolü:** `npm run build` + `npx next start -p 3099` üzerinde `/`, `/ders-secimi`, `/oneriler`, `/danisman` ve tüm `/api/*` uç noktaları HTTP 200 ile doğrulandı.
- **Kalite kapıları:** `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` ve gizli anahtar taraması başarılı.

## Şartnameden Gelen Kabul Testleri (AC-01..AC-08)

| No | Gereksinim | Senaryo Özeti | Otomatik / Canlı Doğrulama | Sonuç |
| --- | --- | --- | --- | --- |
| AC-01 | FR-04 | `ORN201` ve `ORN203` ile plan kurma, kaydetme ve yeniden açma | `tests/kabul-testleri.test.ts`, `tests/api.test.ts`, `/ders-secimi` | Geçti |
| AC-02 | FR-05 | `ORN103` geçilmeden `ORN202` eklenince ön koşul ihlali (`K-01`) | `tests/kabul-testleri.test.ts`, `tests/kural-motoru.test.ts`, `/ders-secimi` | Geçti |
| AC-03 | FR-05 | 32 AKTS plan `K-02` ile işaretlenir (toplam + sınır); 30 AKTS temiz | `tests/kabul-testleri.test.ts`, `tests/plan-denetimi.test.ts`, `/ders-secimi` | Geçti |
| AC-04 | FR-06 | Hedefi girilmiş öğrenci gerekçeli ve dayanaklı AI önerisi alır | `tests/kabul-testleri.test.ts`, `tests/oneri-servisi.test.ts`, `/oneriler` | Geçti |
| AC-05 | FR-06 | Sahte AI yanıtındaki katalog dışı (`ORN999`) ve ön koşulsuz (`ORN202`) ders işaretlenir, eklenemez (409) | `tests/kabul-testleri.test.ts`, `tests/oneri-servisi.test.ts`, `/oneriler` | Geçti |
| AC-06 | FR-09 | AI servisi kapalıyken anlaşılır hata döner, plan bozulmaz, elle ders eklenir | `tests/kabul-testleri.test.ts`, `tests/oneri-servisi.test.ts`, `/oneriler` | Geçti |
| AC-07 | FR-08 | Karar sonrası öneri, gerekçe, model sürümü ve karar geçmişte kalır | `tests/kabul-testleri.test.ts`, `tests/oneri-gecmisi.test.ts`, `/oneriler` | Geçti |
| AC-08 | Kurulum | `npm run db:kur` + `npm run build` + `npx next start` örnek veriyle açılır; anahtar taraması temiz | Canlı sunucu + `.github/workflows/ci.yml` (`gitleaks`) | Geçti |

## Ekip Kabul Testleri ve Danışman Akışı (AC-09..AC-17)

| No | Gereksinim | Senaryo Özeti | Sonuç |
| --- | --- | --- | --- |
| AC-09 | FR-01 | Hedef güncellenip korunur; boş hedef reddedilir (400 + alan hatası) | Geçti |
| AC-10 | FR-02 | Danışman ders/dönem CRUD yapar; öğrenci yalnızca okuyabilir (403) | Geçti |
| AC-11 | FR-03 | Tamamlanan (3 ders) ve planlanan (2 ders) ayrı listelerde döner ve görünür | Geçti |
| AC-12 | FR-05 | Geçilmiş ders ve çift kayıt `K-03` ile bildirilir | Geçti |
| AC-13 | FR-07 | Sabit tavsiye etiketi görünür; `KABUL` ve `DUZENLENDI` plana girer, `RED` girmez | Geçti |
| AC-14 | FR-10 | Danışman planı onaylar; yorumlu düzeltme ister; yorumsuz düzeltme reddedilir (400) | Geçti |
| AC-15 | FR-10 | Öğrenci rolü veya rolsüz değerlendirme isteği reddedilir (403) | Geçti |
| AC-16 | FR-10 | 32 AKTS'lik ihlalli plan onaylanamaz (409), plan `INCELEMEDE` kalır | Geçti |
| AC-17 | FR-10 | Onaylı planda ders değişince durum `INCELEMEDE` olur, önceki onay geçmişte kalır | Geçti |

## Açık Kritik Hatalar Listesi

| No | Önem | Açıklama | Durum |
| --- | --- | --- | --- |
| — | — | Açık kritik hata bulunmuyor. | Temiz |

