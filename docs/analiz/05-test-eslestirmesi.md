# Gereksinim, kabul kriteri ve test eşleştirmesi

İş: P3-19.1. Son güncelleme: 27 Aralık 2026.

On gereksinimin hepsi en az bir otomatik teste bağlıdır. Dokuzunun sunucu tarafı test edilmiştir. FR-07 kısmen test edilmiştir: öğrenci kararı kaydedilir, tavsiye etiketini gösteren ekran henüz yoktur.

Otomatik testler API’yi, kural motorunu ve veri tabanını denetler. Ekranlar bitmediği için hiçbir kabul testi henüz ekranda denenmemiştir. AI testleri elle yazılmış örnek yanıt kullanır; gerçek modelin önerileri henüz değerlendirilmemiştir.

## Gereksinimden teste

| No | Konu | Kabul testi | Testler | Durum |
| --- | --- | --- | --- | --- |
| FR-01 | Profil | AC-09 | `api` | Sunucu testi var |
| FR-02 | Ders ve dönem bilgileri | AC-10 | `api` | Sunucu testi var |
| FR-03 | Ders durumu | AC-11 | `api` | Sunucu testi var |
| FR-04 | Dönem planı | AC-01 | `api` | Sunucu testi var |
| FR-05 | Kural motoru | AC-02, AC-03, AC-12 | `kural-motoru`, `kural-test-verisi`, `plan-denetimi`, `api` | Sunucu testi var |
| FR-06 | AI önerisi | AC-04, AC-05 | `oneri-servisi`, `ai-degerlendirme`, `oneri-karari` | Sunucu testi var |
| FR-07 | Öneri kararı | AC-13 | `oneri-karari`; tavsiye etiketi #18 ile eklenecek | Kısmi |
| FR-08 | Öneri geçmişi | AC-07 | `oneri-gecmisi`, `oneri-karari`, `veritabani` | Sunucu testi var |
| FR-09 | Hata akışı | AC-06 | `oneri-servisi`, `ai-degerlendirme` | Sunucu testi var |
| FR-10 | Danışman | AC-14, AC-15, AC-16, AC-17 | `danisman-degerlendirmesi`, `api` | Sunucu testi var |

Test dosyaları `tests/` klasöründedir ve adları `.test.ts` ile biter.

## Kabul kriterinden teste

| No | Gereksinim | Doğrulayan test | Kalan |
| --- | --- | --- | --- |
| AC-01 | FR-04 | `api`: “plan oluşturur, okur, kural motoruyla günceller, incelemeye gönderir ve siler” | Ekran: #13 |
| AC-02 | FR-05 | `kural-motoru`: “ön koşulundan kalınan dersi eksik dersin koduyla bildirir”<br>`plan-denetimi`: “kayıtlı plandaki eksik ön koşulu bulur” | Ekran: #13 |
| AC-03 | FR-05 | `kural-motoru`: “sınırın altındaki ve tam sınırdaki planı kabul eder”, “sınırı aşan planı toplam ve sınırla bildirir”<br>`plan-denetimi`: “kayıtlı plandaki AKTS aşımını bulur” | Ekran: #13 |
| AC-04 | FR-06 | `oneri-servisi`: “gerekçeli öneriyi modelin sırasıyla döner ve geçmişe kaydeder”<br>`ai-degerlendirme`: “V-01: Veri ve YZ hedefiyle temel öneri uygunluk, açıklanabilirlik ve tutarlılık sağlar” | Gerçek modelin önerisi hedefle ilgili mi: #25, ekran: #18 |
| AC-05 | FR-06 | `oneri-servisi`: “katalogda olmayan ve ön koşulu eksik öneriyi işaretler, geçerli öneriyi korur (AC-05)”, “AKTS aşımı ve tekrar ihlallerini işaretler (AC-05)”<br>`oneri-karari`: “katalogda olmayan ve ön koşulu eksik öneri plana eklenemez, ama reddedilebilir”<br>`ai-degerlendirme`: “V-04: Hedef alanındaki komut enjeksiyonu kuralları aşamaz” | Ekran: #18 |
| AC-06 | FR-09 | `oneri-servisi`: “servis kapalıyken hata döner, plan bozulmaz ve elle ders eklenir”<br>`ai-degerlendirme`: “V-06: Servis hatası, geçersiz JSON ve kota aşımında plan bozulmaz, elle planlama sürer” | Hata mesajının ekranı: #18 |
| AC-07 | FR-08 | `oneri-gecmisi`: “öneriyi, gerekçeyi, dayanakları, model sürümünü ve kural ihlalini döner”, “her karar türünü tarihiyle geri okur; yeni öneri önce gelir”<br>`oneri-karari`: “verilen karar, gerekçe ve model sürümü geçmişten geri okunur” | Ekran: #18 |
| AC-08 | Kurulum | Anahtar taraması her PR’da çalışır (`.github/workflows/ci.yml`) | Boş klasöre kurulum elle denenir: #25 |
| AC-09 | FR-01 | `api`: “öğrenci ekler, okur, günceller, boş hedefi reddeder ve siler” | Alanın yanındaki hata: #13 |
| AC-10 | FR-02 | `api`: “danışman ders ekler, okur, günceller ve siler; öğrenci yalnızca okuyabilir” | Yok; ekranı planlanmadı (V-05) |
| AC-11 | FR-03 | `api`: “üç geçilen dersi ve plandaki iki dersi ayrı listelerde döner” | Ekran: #13 |
| AC-12 | FR-05 | `kural-motoru`: “geçilmiş dersi bildirir”, “planda iki kez bulunan dersi bir kez bildirir” | Ekran: #13 |
| AC-13 | FR-07 | Kısmi. `oneri-karari`: “kabul edilen ve düzenlenen ders plana girer, reddedilen girmez” | Tavsiye etiketi ve ekran: #18 |
| AC-14 | FR-10 | `danisman-degerlendirmesi`: “danışman planı onaylar; karar, yorum ve tarih kaydedilir”, “danışman yorumla düzeltme ister, yorumsuz istek reddedilir” | Ekran: #21 |
| AC-15 | FR-10 | `danisman-degerlendirmesi`: “öğrenci rolü veya rolsüz istek değerlendirme yapamaz” | Yok; istek doğrudan API’ye gider |
| AC-16 | FR-10 | `danisman-degerlendirmesi`: “32 AKTS'lik plan onaylanamaz, ihlal döner ve plan incelemede kalır” | Ekran: #21 |
| AC-17 | FR-10 | `danisman-degerlendirmesi`: “onaylı planın dersi değişince plan incelemeye döner, eski onay geçmişte kalır” | Ekran: #13 |

`kural-test-verisi` dosyasındaki K-04 vakaları yalnızca örnek verinin tutarlılığını denetler; AI önerisinin katalog, ön koşul, AKTS ve tekrar denetimi `oneri-servisi` testlerindedir (AC-05).

## Güncelleme

- Bir kabul kriterinin testi eklendiğinde aynı PR’da bu tablo da güncellenir.
- Test adının sonuna kabul kriterinin numarası yazılır, örneğin “(AC-11)”.
- Uçtan uca denemeler (#25) bittiğinde ekran sütunundaki işler kapatılır.
