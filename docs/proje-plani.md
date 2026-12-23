# Proje planı

P3-05 çıktısıdır. Görevler GitHub issue'larında, riskler [risk-kaydi.md](risk-kaydi.md) dosyasındadır.

## MVP

MVP tek bir akışı uçtan uca çalıştırır:

1. Öğrenci profilini ve hedefini girer.
2. Bir dönem için ders planı kurar.
3. Kural motoru planı denetler.
4. AI gerekçeli ders önerisi verir, öğrenci karar verir.
5. Danışman planı onaylar veya yorum yazarak düzeltme ister.

| Gereksinim | MVP'de olan | Sonraya kalabilecek |
| --- | --- | --- |
| FR-01 Profil | Takma ad, hedef, seviye | Birden çok hedef |
| FR-02 Ders bilgileri | Ders, dönem, AKTS ve ön koşul yönetimi | Dosyadan toplu aktarma |
| FR-03 Ders durumu | Tamamlanan ve planlanan ders listesi | Grafik, not ortalaması |
| FR-04 Dönem planı | Plan kurma, kaydetme, yeniden açma | Birden çok dönemi birlikte planlama |
| FR-05 Kural motoru | Ön koşul, en fazla AKTS, ders tekrarı | Ders saati çakışması |
| FR-06 AI önerisi | Hedefe ve kayıtlara göre gerekçeli öneri | Sohbet, uzun vadeli yol |
| FR-07 Öneri kararı | Tavsiye etiketi, kabul, ret, düzenleme | Öneriyi puanlama |
| FR-08 Öneri geçmişi | Öneri, gerekçe, model sürümü, karar | Arama, dışa aktarma |
| FR-09 Hata akışı | Anlaşılır mesaj, elle planlamaya devam | Yeniden deneme kuyruğu |
| FR-10 Danışman | Planı ve geçmişi görme, onay, düzeltme isteme, yorum | Mesajlaşma, bildirim |

Parolalı giriş, PWA ve canlı adreste yayın MVP dışındadır.

## Teknoloji kararları

| Karar | Gerekçe |
| --- | --- |
| Next.js ve TypeScript | Arayüz ve API tek projede; AI anahtarı sunucuda kalır |
| SQLite | Ayrı veri tabanı sunucusu kurulmaz |
| Prisma 7 | Prisma 8'de SQLite desteği henüz erken erişimde ([destek sayfası](https://www.prisma.io/docs/versioning-and-support)) |
| TypeScript 6.0 | Next.js'in ESLint ayarı henüz 6.1 ve sonrasını desteklemiyor |
| Parola yerine örnek kullanıcı seçimi | Belgelerde parola şartı yok; rol kontrolü sunucuda yapılır |

Canlı adres istenirse PostgreSQL'e geçilir ve migration dosyaları yeniden üretilir.

## Kod işlerinin rollere dağılımı

| Rol | Kod işleri |
| --- | --- |
| Lider | P3-05.1 proje iskeleti, P3-07 şema, P3-13 AI servisi |
| Analist | P3-10 kural motoru, P3-15 öneri geçmişi, P3-15.1 danışman değerlendirmesi |
| Test/Kalite | P3-05.2 otomatik kontrol, P3-08 CRUD API, P3-16 AI denetimi |
| Dokümantasyon/Sunum | P3-06.1 arayüz iskeleti, P3-09, P3-14 ve P3-15.2 ekranları |

## AI maliyeti

Hedef maliyet 0 dolardır; Gemini ücretsiz katmanı kullanılır. Ücretli kullanım gerekirse önerilen toplam üst sınır 5 dolardır ve önce ekip onayı aranır.

| Model | Ücretsiz katman | Girdi, 1 milyon token | Çıktı, 1 milyon token | 1.000 öneri tahmini |
| --- | --- | --- | --- | --- |
| `gemini-3.5-flash-lite` (seçilen) | Var | 0,30 $ | 2,50 $ | 3,40 $ |
| `gemini-3.1-flash-lite` | Var | 0,25 $ | 1,50 $ | 2,25 $ |

Tahmin, öneri başına 3.000 girdi ve 1.000 çıktı tokenı varsayar. Fiyatlar [Google'ın fiyat sayfasının](https://ai.google.dev/gemini-api/docs/pricing) 27 Ekim 2026 tarihli kopyasındandır; anahtar açılırken yeniden bakılmalıdır.

- **Kota:** Google ücretsiz katman için sabit bir sayı yayımlamaz. Kota proje başına uygulanır ve AI Studio'da görünür ([kota sayfası](https://ai.google.dev/gemini-api/docs/rate-limits)).
- **Veri:** Ücretsiz katmanda gönderilen içerik Google ürünlerini geliştirmek için kullanılabilir ve insanlar tarafından okunabilir ([koşullar](https://ai.google.dev/gemini-api/terms)). Bu yüzden yalnızca sentetik veri gönderilir.
- **Çağrı:** AI yalnızca kullanıcı düğmeye basınca çağrılır. Uygulama genelinde günde 50 çağrı sınırı önerilir.
- **Test:** Otomatik testler gerçek AI yerine kayıtlı örnek yanıt kullanır.
