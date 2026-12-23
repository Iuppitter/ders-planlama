# Örnek akademik kurallar

İş: P3-03

**Bu belgedeki bütün kurallar, dersler ve sınırlar varsayımsaldır. Hiçbir kurumun gerçek mevzuatını veya ders kataloğunu göstermez.**

Uygulama beş örnek kural tanımlar. K-01 ile K-04 MVP’de kodlanır, K-05 yalnızca tanımlanır.

| No | Kural | MVP’de | Kodlandığı iş |
| --- | --- | --- | --- |
| K-01 | Ön koşul tamamlanmış olmalı | Evet | P3-10 |
| K-02 | Dönem AKTS sınırı aşılmamalı | Evet | P3-10 |
| K-03 | Aynı ders tekrar eklenmemeli | Evet | P3-10 |
| K-04 | Ders katalogda bulunmalı | Evet | P3-16 (AI önerisinin denetimi) |
| K-05 | Ders saatleri çakışmamalı | Hayır | Sonraya kaldı |

## Örnek veriler

### Ders kataloğu

| Kod | Ders | AKTS | Ön koşul |
| --- | --- | --- | --- |
| ORN101 | Programlamaya Giriş | 6 | Yok |
| ORN102 | Veri Yapıları | 6 | ORN101 |
| ORN103 | Ayrık Matematik | 5 | Yok |
| ORN104 | Matematik I | 6 | Yok |
| ORN201 | Veri Tabanı Sistemleri | 6 | ORN102 |
| ORN202 | Algoritma Analizi | 6 | ORN102, ORN103 |
| ORN203 | Web Programlama | 5 | ORN101 |
| ORN204 | İşletim Sistemleri | 6 | ORN102 |
| ORN205 | Olasılık ve İstatistik | 5 | ORN104 |
| ORN206 | Yazılım Mühendisliği | 5 | ORN102 |
| ORN207 | Teknik İletişim | 3 | Yok |
| ORN301 | Makine Öğrenmesi | 6 | ORN202, ORN205 |

### Örnek öğrenci

- **Takma ad:** ornek-ogrenci-1
- **Hedef:** Veri ve yapay zekâ alanında ilerlemek
- **Geçtiği dersler:** ORN101, ORN102, ORN104
- **Kaldığı ders:** ORN103
- **Planladığı dönemin AKTS sınırı:** 30

## K-01 Ön koşul

Bir ders, bütün ön koşulları plan döneminden önce geçilmişse plana uygundur.

- Kalınan veya hâlâ devam eden ders ön koşulu karşılamaz.
- Ön koşulu aynı dönemde almak yeterli değildir.
- Birden çok ön koşul varsa hepsi gerekir. “Biri yeterli” türündeki ön koşullar MVP’de yoktur.

| Örnek plan | Sonuç | Neden |
| --- | --- | --- |
| ORN201 | Geçer | ORN102 geçilmiş |
| ORN202 | Kalır | ORN103 geçilmemiş |
| ORN103 ve ORN202 | Kalır | ORN103 aynı dönemde; önceden geçilmiş olmalı |
| ORN301 | Kalır | ORN202 ve ORN205 geçilmemiş; mesaj ikisini de yazar |

## K-02 En fazla AKTS

Plandaki derslerin AKTS toplamı, dönemin sınırını aşamaz. Sınıra eşit olmak uygundur. Örnek sınır 30 AKTS’dir ve dönem kaydında tutulur.

| Örnek plan | Toplam | Sonuç |
| --- | --- | --- |
| ORN103, ORN201, ORN203, ORN204, ORN205 | 27 | Geçer |
| Yukarıdakiler ve ORN207 | 30 | Geçer (tam sınırda) |
| ORN103, ORN201, ORN203, ORN204, ORN205, ORN206 | 32 | Kalır |

## K-03 Ders tekrarı

Bir ders aynı plana iki kez eklenemez ve daha önce geçilmiş ders yeniden alınamaz. Kalınan ders yeniden alınabilir. Not yükseltmek için ders tekrarı MVP’de yoktur.

| Örnek plan | Sonuç | Neden |
| --- | --- | --- |
| ORN103 | Geçer | Dersten kalınmış, yeniden alınabilir |
| ORN102 | Kalır | Ders zaten geçilmiş |
| ORN201 ve ORN201 | Kalır | Aynı ders iki kez eklenmiş |

## K-04 Katalogda bulunma

Plana yalnızca katalogda kayıtlı bir ders girebilir. Arayüzde dersler listeden seçildiği için bu kural asıl olarak AI önerilerini denetler.

| Örnek öneri | Sonuç | Neden |
| --- | --- | --- |
| ORN205 | Geçer | Katalogda var |
| ORN999 | Kalır | Katalogda yok |

## K-05 Ders saati çakışması

Aynı gündeki iki dersin saatleri kesişiyorsa plan çakışır. Kesişme şöyle bulunur: birinci ders ikincisi bitmeden başlıyor **ve** ikinci ders birincisi bitmeden başlıyor.

| Birinci ders | İkinci ders | Sonuç | Neden |
| --- | --- | --- | --- |
| ORN201, Pazartesi 09.00–12.00 | ORN203, Pazartesi 13.00–15.00 | Geçer | Saatler ayrı |
| ORN201, Pazartesi 09.00–12.00 | ORN204, Pazartesi 12.00–14.00 | Geçer | Biri bitince diğeri başlıyor |
| ORN201, Pazartesi 09.00–12.00 | ORN205, Pazartesi 11.00–13.00 | Kalır | 11.00–12.00 arası ortak |

Bu kural kodlanmaz, çünkü önerilen veri modelinde ders saati yoktur. Eklenmesi için ders, dönem, gün, başlangıç ve bitiş alanları olan ayrı bir tablo gerekir.

## Kural motorunun davranışı

- **Girdi:** plandaki dersler (AKTS ve ön koşullarıyla), öğrencinin ders kayıtları, plan dönemi ve AKTS sınırı.
- **Çıktı:** ihlal listesi. Her ihlalde kural numarası, ilgili ders kodları ve Türkçe mesaj bulunur. Liste boşsa plan uygundur.
- Motor ilk ihlalde durmaz, hepsini bildirir.
- Aynı girdi her zaman aynı sonucu verir. Motor AI servisini çağırmaz.
- İhlalli plan taslak olarak kaydedilebilir ve incelemeye gönderilebilir, fakat onaylanamaz. İhlalli AI önerisi plana eklenemez.

| Kural | Mesaj örneği |
| --- | --- |
| K-01 | ORN202 için önce ORN103 dersini geçmelisiniz. |
| K-02 | Plan 32 AKTS; bu dönemin sınırı 30 AKTS. |
| K-03 (geçilmiş ders) | ORN102 dersini zaten geçtiniz. |
| K-03 (çift kayıt) | ORN201 planda birden çok kez var. |
| K-04 | ORN999 ders kataloğunda yok. |
