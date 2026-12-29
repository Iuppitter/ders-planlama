# Gereksinim, kabul kriteri ve test eşleştirmesi

İş: P3-19.1, P3-19 (#25). Son güncelleme: 29 Aralık 2026.

On gereksinimin hepsi hem sunucu tarafında hem de arayüz ekranlarında (`/`, `/ders-secimi`, `/oneriler`, `/danisman`) uçtan uca doğrulanmıştır. Ayrıntılı sonuçlar `docs/test/butunlesik-erken-test.md`, `docs/test/uctan-uca-kabul-testleri.md` ve `docs/test/guvenlik-gizlilik-kontrolu.md` belgelerindedir.

## Gereksinimden teste

| No | Konu | Kabul testi | Testler | Durum |
| --- | --- | --- | --- | --- |
| FR-01 | Profil | AC-09 | `api`, `kabul-testleri` | Doğrulandı |
| FR-02 | Ders ve dönem bilgileri | AC-10 | `api`, `guvenlik-gizlilik` | Doğrulandı |
| FR-03 | Ders durumu | AC-11 | `api`, `kabul-testleri` | Doğrulandı |
| FR-04 | Dönem planı | AC-01 | `api`, `kabul-testleri` | Doğrulandı |
| FR-05 | Kural motoru | AC-02, AC-03, AC-12 | `kural-motoru`, `kural-test-verisi`, `plan-denetimi`, `api`, `kabul-testleri` | Doğrulandı |
| FR-06 | AI önerisi | AC-04, AC-05 | `oneri-servisi`, `ai-degerlendirme`, `oneri-karari`, `kabul-testleri` | Doğrulandı |
| FR-07 | Öneri kararı | AC-13 | `oneri-karari`, `kabul-testleri`, `/oneriler` | Doğrulandı |
| FR-08 | Öneri geçmişi | AC-07 | `oneri-gecmisi`, `oneri-karari`, `veritabani`, `kabul-testleri` | Doğrulandı |
| FR-09 | Hata akışı | AC-06 | `oneri-servisi`, `ai-degerlendirme`, `kabul-testleri` | Doğrulandı |
| FR-10 | Danışman | AC-14, AC-15, AC-16, AC-17 | `danisman-degerlendirmesi`, `api`, `kabul-testleri`, `guvenlik-gizlilik` | Doğrulandı |

Test dosyaları `tests/` klasöründedir ve adları `.test.ts` ile biter.

## Kabul kriterinden teste

| No | Gereksinim | Doğrulayan test | Kalan |
| --- | --- | --- | --- |
| AC-01 | FR-04 | `api`, `kabul-testleri`, `/ders-secimi` | Yok |
| AC-02 | FR-05 | `kural-motoru`, `plan-denetimi`, `kabul-testleri`, `/ders-secimi` | Yok |
| AC-03 | FR-05 | `kural-motoru`, `plan-denetimi`, `kabul-testleri`, `/ders-secimi` | Yok |
| AC-04 | FR-06 | `oneri-servisi`, `ai-degerlendirme`, `kabul-testleri`, `/oneriler` | Yok |
| AC-05 | FR-06 | `oneri-servisi`, `oneri-karari`, `ai-degerlendirme`, `kabul-testleri`, `/oneriler` | Yok |
| AC-06 | FR-09 | `oneri-servisi`, `ai-degerlendirme`, `kabul-testleri`, `/oneriler` | Yok |
| AC-07 | FR-08 | `oneri-gecmisi`, `oneri-karari`, `kabul-testleri`, `/oneriler` | Yok |
| AC-08 | Kurulum | `.github/workflows/ci.yml` (`gitleaks`), canlı kurulum ve `guvenlik-gizlilik` | Yok |
| AC-09 | FR-01 | `api`, `OgrenciPanosu.tsx` | Yok |
| AC-10 | FR-02 | `api`, `guvenlik-gizlilik` | Yok |
| AC-11 | FR-03 | `api`, `OgrenciPanosu.tsx` | Yok |
| AC-12 | FR-05 | `kural-motoru`, `DersSecimiEkrani.tsx` | Yok |
| AC-13 | FR-07 | `oneri-karari`, `kabul-testleri`, `AiOneriEkrani.tsx` | Yok |
| AC-14 | FR-10 | `danisman-degerlendirmesi`, `kabul-testleri`, `DanismanEkrani.tsx` | Yok |
| AC-15 | FR-10 | `danisman-degerlendirmesi`, `kabul-testleri`, `guvenlik-gizlilik` | Yok |
| AC-16 | FR-10 | `danisman-degerlendirmesi`, `DanismanEkrani.tsx` | Yok |
| AC-17 | FR-10 | `danisman-degerlendirmesi`, `kabul-testleri`, `DersSecimiEkrani.tsx` | Yok |

`kural-test-verisi` dosyasındaki K-04 vakaları yalnızca örnek verinin tutarlılığını denetler; AI önerisinin katalog, ön koşul, AKTS ve tekrar denetimi `oneri-servisi` testlerindedir (AC-05).

## Güncelleme

- Bir kabul kriterinin testi eklendiğinde aynı PR’da bu tablo da güncellenir.
- Test adının sonuna kabul kriterinin numarası yazılır, örneğin “(AC-11)”.
- Uçtan uca denemeler (#25) bittiğinde ekran sütunundaki işler kapatılır.
