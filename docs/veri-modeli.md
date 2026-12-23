# Veri modeli

P3-04 çıktısıdır: ER diyagramı, veri sözlüğü ve 3NF kontrolü. Dayandığı belgeler [gereksinimler](analiz/02-gereksinimler.md), [örnek kurallar](analiz/03-ornek-kurallar.md) ve [AI tasarımı](analiz/04-ai-tasarimi.md).

## ER diyagramı

![Ders planlama veri tabanının ER diyagramı: 13 tablo, alanları, anahtarları ve ilişkileri](er-diyagrami.png)

PK birincil anahtar, FK yabancı anahtar, UK benzersiz alandır. Çizgilerin uçlarındaki 1, 0..1 ve N kaç kayıt olabileceğini gösterir. Şema değişirse görsel ve aşağıdaki tablo da güncellenir.

| Tablo | İlişki | Tablo | Kaç kayıt |
| --- | --- | --- | --- |
| Ogrenci | alır | DersKaydi | 1 – N |
| Ogrenci | kurar | DonemPlani | 1 – N |
| Donem | döneminde | DersKaydi | 1 – N |
| Donem | için | DonemPlani | 1 – N |
| Ders | kaydedilir | DersKaydi | 1 – N |
| Ders | planlanır | DonemPlaniDetay | 1 – N |
| Ders | ön koşul ister | OnKosul | 1 – N |
| Ders | ön koşul olur | OnKosul | 1 – N |
| DonemPlani | içerir | DonemPlaniDetay | 1 – N |
| DonemPlani | değerlendirilir | DanismanDegerlendirmesi | 1 – N |
| Danisman | yazar | DanismanDegerlendirmesi | 1 – N |
| DonemPlani | için üretilir | AiOneri | 1 – N |
| AiOneri | önerir | AiOneriDersi | 1 – N |
| AiOneri | uyarır | AiOneriUyari | 1 – N |
| Ders | önerilen | AiOneriDersi | 0..1 – N |
| Ders | yerine seçilen | AiOneriDersi | 0..1 – N |
| AiOneriDersi | ihlal eder | AiOneriIhlali | 1 – N |

## Veri sözlüğü

`id` alanları otomatik artan birincil anahtardır. Boş bırakılabilen alanlar ayrıca belirtilir; diğerleri zorunludur.

### Ogrenci

| Alan | Anlamı | Kısıt |
| --- | --- | --- |
| takmaAd | Örnek kullanıcı adı | Benzersiz; gerçek ad veya numara yazılmaz |
| hedef | Öğrencinin akademik hedefi | 1–300 karakter |
| seviye | Kaçıncı yarıyılda olduğu | 1–8 |

### Danisman

| Alan | Anlamı | Kısıt |
| --- | --- | --- |
| takmaAd | Örnek danışman adı | Benzersiz |

### Ders ve OnKosul

| Alan | Anlamı | Kısıt |
| --- | --- | --- |
| Ders.kod | Ders kodu | Benzersiz |
| Ders.ad | Ders adı | |
| Ders.akts | Dersin AKTS değeri | 0'dan büyük |
| OnKosul.dersId | Ön koşulu olan ders | FK → Ders |
| OnKosul.onKosulDersId | Önceden geçilmesi gereken ders | FK → Ders; dersin kendisi olamaz |

`OnKosul` tablosunun birincil anahtarı iki alanın birlikte kendisidir. Bir dersin birden çok satırı varsa hepsi gerekir.

### Donem

| Alan | Anlamı | Kısıt |
| --- | --- | --- |
| yil | Akademik yılın başladığı yıl; 2026-2027 için 2026 | yil ve ad birlikte benzersiz |
| ad | `GUZ` veya `BAHAR` | |
| maxAkts | Dönemin AKTS sınırı | 0'dan büyük |

Aynı `yil` değerinde `GUZ`, `BAHAR` döneminden önce gelir.

### DersKaydi

| Alan | Anlamı | Kısıt |
| --- | --- | --- |
| ogrenciId, dersId, donemId | Kim, hangi dersi, hangi dönemde aldı | FK; üçü birlikte benzersiz |
| durum | `DEVAM`, `GECTI` veya `KALDI` | |

Kalınan ders başka bir dönemde yeniden alınabilir ve ayrı satır olur.

### DonemPlani ve DonemPlaniDetay

| Alan | Anlamı | Kısıt |
| --- | --- | --- |
| DonemPlani.ogrenciId, donemId | Planın sahibi ve dönemi | FK; ikisi birlikte benzersiz |
| DonemPlani.durum | `TASLAK`, `INCELEMEDE`, `DUZELTME_ISTENDI`, `ONAYLANDI` | Başlangıç `TASLAK` |
| DonemPlani.olusturulma, guncellenme | Kayıt zamanları | Otomatik |
| DonemPlaniDetay.planId, dersId | Plandaki bir ders | FK; ikisi birlikte benzersiz |

Durumlar arasındaki geçişi veri tabanı değil, uygulama denetler.

### DanismanDegerlendirmesi

| Alan | Anlamı | Kısıt |
| --- | --- | --- |
| planId, danismanId | Hangi planı kim değerlendirdi | FK |
| karar | `ONAYLANDI` veya `DUZELTME_ISTENDI` | |
| yorum | Danışmanın yorumu | 1–500 karakter; onayda boş olabilir, düzeltme isteğinde zorunlu |
| tarih | Karar zamanı | Otomatik |

Her karar yeni bir satırdır, böylece eski değerlendirmeler korunur.

### AiOneri ve AiOneriUyari

| Alan | Anlamı | Kısıt |
| --- | --- | --- |
| AiOneri.planId | Önerinin üretildiği plan | FK |
| AiOneri.ozet | Önerinin kısa özeti | |
| AiOneri.model | Kullanılan modelin adı | |
| AiOneri.istemSurumu | Kullanılan istemin sürümü | |
| AiOneri.tarih | Üretim zamanı | Otomatik |
| AiOneriUyari.metin | AI'nin bildirdiği tek bir belirsizlik | |

### AiOneriDersi

| Alan | Anlamı | Kısıt |
| --- | --- | --- |
| oneriId | Bağlı olduğu öneri | FK |
| onerilenKod | AI'nin yazdığı ders kodu | Katalogda olmayabilir |
| dersId | Kodun katalogdaki karşılığı | FK; katalogda yoksa boş |
| gerekce | Dersin neden önerildiği | |
| hedefDayanagi, tamamlananDerslerDayanagi, planKisitlariDayanagi | Gerekçede yararlanılan bilgi türleri | En az biri doğru |
| karar | `BEKLIYOR`, `KABUL`, `DUZENLENDI` veya `RED` | Başlangıç `BEKLIYOR`; `KABUL` için dersId dolu olmalı |
| kararTarihi | Öğrencinin karar verdiği zaman | Yalnızca `BEKLIYOR` iken boş |
| secilenDersId | Öğrencinin bunun yerine seçtiği ders | FK; yalnızca `DUZENLENDI` iken dolu |

### AiOneriIhlali

| Alan | Anlamı | Kısıt |
| --- | --- | --- |
| oneriDersiId | İhlalin ait olduğu önerilen ders | FK |
| kuralNo | `K-01`, `K-02`, `K-03` veya `K-04` | |
| mesaj | Kural motorunun Türkçe mesajı | |

Satır yoksa öneri kurallara uygundur.

## Silme davranışı

| Silinen kayıt | Sonuç |
| --- | --- |
| Öğrenci | Ders kayıtları ve planları da silinir; değerlendirilmiş planı varsa silme reddedilir |
| Plan | Dersleri ve AI önerileri de silinir; değerlendirmesi varsa silme reddedilir |
| Ders | Kendi ön koşul satırları da silinir; kayıtta, planda, öneride veya başka dersin ön koşulunda kullanılıyorsa silme reddedilir |
| Dönem | Kaydı veya planı varsa silme reddedilir |
| Danışman | Değerlendirmesi varsa silme reddedilir |

## Şartnamedeki modelden farklar

Şartname önerilen modelin gerekçeyle değiştirilmesine izin verir.

| Şartnamede | Burada | Gerekçe |
| --- | --- | --- |
| Ders.onkosul alanı | OnKosul tablosu | Bir dersin birden çok ön koşulu olabilir |
| DersKaydi durum ve sonuc | Tek `durum` alanı | Sonuç durumu belirler; ikisini tutmak çelişkiye yol açar |
| DersKaydi'nda dönem yok | donemId eklendi | Kural K-01, dersin plan döneminden önce geçilmesini ister |
| Donem'de sınır yok | maxAkts eklendi | Kural K-02 sınırı dönemden okur |
| AI_Oneri.ogrenci_id | Yok | Öğrenci plandan bulunur; ayrı tutulursa 3NF bozulur |
| AI_Oneri gerekce ve durum | AiOneriDersi tablosunda | Gerekçe ve karar her ders için ayrıdır |
| Danışman tablosu yok | Danisman ve DanismanDegerlendirmesi | FR-10 karar, yorum ve geçmiş ister |

## 3NF kontrolü

**1NF:** Her alan tek değer tutar. Ön koşullar, plan dersleri, AI uyarıları ve kural ihlalleri liste olarak değil, ayrı tablolarda satır olarak durur. Dayanaklar en fazla üç sabit türdür ve ayrı evet/hayır alanlarıdır.

**2NF:** Bileşik birincil anahtarı olan tek tablo `OnKosul`'dur ve anahtar dışında alanı yoktur. Diğer tabloların birincil anahtarı tek alandır. Bileşik benzersiz alanlarda da kısmi bağımlılık yoktur: örneğin `maxAkts` yalnızca yıla veya yalnızca dönem adına bağlı değildir.

**3NF:** Anahtar olmayan alanlar yalnızca kendi tablosunun anahtarına bağlıdır. Şu noktalar ayrıca incelendi:

- Plandaki toplam AKTS saklanmaz, derslerden hesaplanır.
- AI önerisinde öğrenci saklanmaz, plandan bulunur.
- `onerilenKod`, `Ders.kod` alanının kopyası değildir. AI'nin yazdığı metnin kaydıdır; katalogda karşılığı olmayabilir ve katalog kodu sonradan değişebilir.
- `DonemPlani.durum`, son değerlendirmenin kopyası değildir. Onaylı plan değiştirilince durum `INCELEMEDE` olur, eski onay geçmişte kalır.
- `AiOneriIhlali.mesaj`, öneri anındaki sonucun kaydıdır. Aynı kural farklı dersler ve sınırlar için farklı mesaj üretir, bu yüzden `kuralNo` alanından türetilemez.

## Şema değiştirirken

CHECK kısıtları Prisma şemasında yazılamadığı için ilk migration dosyasına elle eklendi. Prisma, SQLite'ta bir tabloyu değiştirirken onu yeniden kurabilir ve bu kısıtları düşürebilir. Yeni migration'ı `npx prisma migrate dev --create-only` ile üretin, gerekiyorsa kısıtları ekleyin. `npm test` düşen kısıtları yakalar.
