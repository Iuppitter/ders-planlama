# Paydaşlar ve kullanım senaryoları

İş: P3-01

Uygulamanın iki kullanıcısı vardır: dönem planını kuran öğrenci ve planı değerlendiren akademik danışman. Yapay zekâ kullanıcı değildir; yalnızca öğrenci isteyince tavsiye üretir.

## Paydaşlar

| Paydaş | Tür | İhtiyacı | Uygulamadaki amacı |
| --- | --- | --- | --- |
| Öğrenci | Kullanıcı | Hangi dersleri alabileceğini ve dönem yükünü görmek | Hedefine uygun, kurallara uyan bir dönem planı kurmak |
| Akademik danışman | Kullanıcı | Planı, ders geçmişini ve kural ihlallerini bir arada görmek | Planı onaylamak veya yorumla düzeltme istemek |
| Dersi yürüten öğretim elemanı | Değerlendiren | Gereksinimlerin karşılandığını kanıtıyla görmek | Çalışan demoyu ve kabul testlerini değerlendirmek |
| Proje ekibi | Geliştiren | Net ve ölçülebilir gereksinimler | Uygulamayı geliştirmek, test etmek ve belgelemek |
| AI servis sağlayıcısı | Dış sistem | Kota ve kullanım koşullarına uyulması | Kendisine gönderilen asgari veriden öneri üretmek |

## Kullanıcı hikâyeleri

| No | Rol | Hikâye | İlgili gereksinim |
| --- | --- | --- | --- |
| KH-01 | Öğrenci | Hedefimi ve seviyemi girmek istiyorum; böylece öneriler bana uygun olur. | FR-01 |
| KH-02 | Öğrenci | Tamamladığım ve planladığım dersleri görmek istiyorum; böylece neyin eksik olduğunu bilirim. | FR-03 |
| KH-03 | Öğrenci | Dönem planı kurup kaydetmek istiyorum; böylece sonra kaldığım yerden devam ederim. | FR-04 |
| KH-04 | Öğrenci | Ön koşul ve AKTS sorunlarını plan kurarken görmek istiyorum; böylece planı danışmana gitmeden düzeltirim. | FR-05 |
| KH-05 | Öğrenci | Hedefime göre gerekçeli ders önerisi almak istiyorum; böylece seçenekleri bilerek değerlendiririm. | FR-06 |
| KH-06 | Öğrenci | Öneriyi kabul etmek, düzenlemek veya reddetmek istiyorum; böylece son karar bende kalır. | FR-07, FR-08 |
| KH-07 | Öğrenci | AI çalışmadığında planımı elle kurmaya devam etmek istiyorum. | FR-09 |
| KH-08 | Danışman | Öğrencinin planını, ders geçmişini ve AI önerilerini görmek istiyorum; böylece kararımı bilgiye dayandırırım. | FR-10 |
| KH-09 | Danışman | Planı onaylamak veya yorumla düzeltme istemek istiyorum; böylece öğrenci ne yapacağını bilir. | FR-10 |
| KH-10 | Danışman | Kurala aykırı planı yanlışlıkla onaylayamamak istiyorum. | FR-05, FR-10 |

## Kullanım senaryoları

### Senaryo 1: Öğrenci dönem planını elle kurar

**Başlangıç:** Öğrenci örnek kullanıcı listesinden seçilmiştir; ders geçmişi kayıtlıdır.

1. Öğrenci dönem seçer ve boş bir plan açar.
2. Katalogdan ders ekler.
3. Kural motoru her değişiklikte planı denetler ve ihlalleri ders adıyla gösterir.
4. Öğrenci planı düzeltir ve kaydeder.
5. Planı danışman incelemesine gönderir.

**Sonuç:** Plan veri tabanındadır, durumu “İncelemede” olur.

**Farklı akış:** İhlal varken de taslak kaydedilebilir ve gönderilebilir, fakat ihlal görünür kalır ve plan onaylanamaz.

### Senaryo 2: Öğrenci AI önerisi alır

**Başlangıç:** Öğrencinin hedefi girilmiştir ve bir taslak planı vardır.

1. Öğrenci “Öneri al” düğmesine basar.
2. Sunucu, alınabilecek dersleri kural motoruyla belirler ve AI servisine yalnızca izinli alanları gönderir.
3. Gelen her öneri kural motorundan yeniden geçer.
4. Öğrenci önerileri gerekçesi, uyarıları ve tavsiye etiketiyle görür.
5. Öneriyi kabul eder, düzenler veya reddeder.

**Sonuç:** Öneri, gerekçe ve karar geçmişe kaydedilir. Kabul edilen dersler plana eklenir.

**Farklı akış:** Servis yanıt vermezse öğrenci anlaşılır bir mesaj görür; planı olduğu gibi kalır ve elle devam eder.

### Senaryo 3: Danışman planı değerlendirir

**Başlangıç:** Durumu “İncelemede” olan bir plan vardır.

1. Danışman planı, ders geçmişini, kural sonuçlarını ve AI önerilerini açar.
2. Planı onaylar veya yorum yazarak düzeltme ister.
3. Öğrenci kararı ve yorumu görür.
4. Düzeltme istendiyse öğrenci planı değiştirip yeniden gönderir.

**Sonuç:** Karar ve yorum kaydedilir.

**Farklı akış:** Planda kural ihlali varsa onay reddedilir ve ihlal danışmana gösterilir. Onaylı plan sonradan değişirse yeniden incelemeye düşer.

## Varsayımlar

Aşağıdakiler belgelerde açıkça yazmayan, ekibin kabul ettiği varsayımlardır.

| No | Varsayım |
| --- | --- |
| V-01 | Gerçek öğrenci veya danışmanla görüşülmedi; ihtiyaçlar proje belgelerinden ve ekip değerlendirmesinden çıkarıldı. |
| V-02 | Kullanıcı parola girmez, örnek öğrenci veya danışmanı listeden seçer. Rol kontrolü yine sunucuda yapılır. |
| V-03 | Uygulamadaki tek danışman rolü bütün örnek öğrencileri görebilir. |
| V-04 | Dersleri plana yalnızca öğrenci ekler veya çıkarır. |
| V-05 | Ders ve dönem kataloğunu danışman rolü yönetir, öğrenci yalnızca okur. MVP’de bu iş API üzerinden yapılır; ayrı bir ekran planlanmamıştır. |
| V-06 | Bir plan tek öğrenciye ve tek döneme aittir. |
| V-07 | Bütün öğrenci, ders ve kural verileri sentetiktir. |
| V-08 | Danışman onayı yalnızca bu örnek uygulamada geçerlidir, resmî ders kaydı onayı değildir. |
