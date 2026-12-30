# Katkı kontrolü

İş: P3-23. 30 Aralık 2026'da GitHub kayıtlarından çıkarıldı; `main` dalındaki son commit [`8ee370f`](https://github.com/Iuppitter/ders-planlama/commit/8ee370f).

Kişiler burada GitHub hesabı ve rolle yazılır. Commit sayısına birleştirme commit'leri ve deponun ilk commit'i katılmaz. İşi kapatan hesap, o işi yapan üye sayılmıştır.

## Özet

| Rol | GitHub hesabı | Bitirdiği iş | Açık işi | Commit | PR | Somut teknik katkı |
| --- | --- | --- | --- | --- | --- | --- |
| Lider | [Iuppitter](https://github.com/Iuppitter) | 12 | 1 | [11](https://github.com/Iuppitter/ders-planlama/commits/main/?author=Iuppitter) | 12 | Proje iskeleti, veri tabanı şeması, kural motoru, AI öneri servisi |
| Analist | [alitekce2005](https://github.com/alitekce2005) | 3 | 0 | [5](https://github.com/Iuppitter/ders-planlama/commits/main/?author=alitekce2005) | 5 | Danışman değerlendirmesi, öneri geçmişi ve öneri kararı API'leri |
| Test/Kalite | [fatih-software](https://github.com/fatih-software) | 8 | 0 | [6](https://github.com/Iuppitter/ders-planlama/commits/main/?author=fatih-software) | 6 | CRUD API, otomatik kontrol, AI önerisinin kurallarla denetimi, kabul testleri |
| Dokümantasyon/Sunum | [rtsar07](https://github.com/rtsar07) | 8 | 0 | [35](https://github.com/Iuppitter/ders-planlama/commits/main/?author=rtsar07) | 0 | Arayüz iskeleti ve dört ekran: öğrenci panosu, ders seçimi, AI önerileri, danışman |

Her üyenin kod içeren en az bir katkısı vardır.

Listeyi okurken bilinmesi gerekenler:

- P3-01, P3-02, P3-03, P3-10 ve P3-11 Analist rolünün işleridir; Lider'in hesabından gönderilmiştir ve orada sayılmıştır.
- Dokümantasyon/Sunum rolünün çalışması PR açılmadan doğrudan `main` dalına yüklenmiştir. Kanıtı aşağıdaki commit'lerdir. 35 commit'in 15'i, yeniden yüklenecek dosyaların silinmesidir.
- Demo senaryosu ve bu liste 54 ve 55 numaralı PR'larla eklendi. İkisi bitmiş iş sayıldı; commit'leri aşağıdaki listede yoktur, PR sayfalarında görülür.
- Satır sayısı karşılaştırması bilerek verilmedi; paket kilidi, görseller ve yeniden yüklenen dosyalar sayıyı yanıltır.

## Lider (`Iuppitter`)

### Bitirdiği işler

- [P3-01 Paydaşlar ve kullanım senaryoları](https://github.com/Iuppitter/ders-planlama/issues/1)
- [P3-02 FR/NFR ve kabul kriterleri](https://github.com/Iuppitter/ders-planlama/issues/2)
- [P3-03 Örnek akademik kurallar](https://github.com/Iuppitter/ders-planlama/issues/3)
- [P3-04 ER diyagramı ve veri sözlüğü](https://github.com/Iuppitter/ders-planlama/issues/5)
- [P3-05 Repo, pano, görev, MVP, risk planı](https://github.com/Iuppitter/ders-planlama/issues/6)
- [P3-05.1 Proje iskeleti](https://github.com/Iuppitter/ders-planlama/issues/7)
- [P3-07 Şema, migration ve örnek veri](https://github.com/Iuppitter/ders-planlama/issues/11)
- [P3-10 Kural motoru](https://github.com/Iuppitter/ders-planlama/issues/14)
- [P3-11 AI girdi/çıktı ve mahremiyet tasarımı](https://github.com/Iuppitter/ders-planlama/issues/15)
- [P3-13 AI öneri servisi](https://github.com/Iuppitter/ders-planlama/issues/17)
- [P3-22.1 Demo senaryosu ve provası](https://github.com/Iuppitter/ders-planlama/issues/30)
- [P3-23 Katkı kontrolü](https://github.com/Iuppitter/ders-planlama/issues/31)

### Açık işleri

- [P3-24 Sürüm, LMS teslimi ve canlı demo](https://github.com/Iuppitter/ders-planlama/issues/32)

### PR'lar

- [33: P3-01 Paydaşlar ve kullanım senaryoları](https://github.com/Iuppitter/ders-planlama/pull/33)
- [34: P3-02 FR/NFR ve kabul kriterleri](https://github.com/Iuppitter/ders-planlama/pull/34)
- [35: P3-03 Örnek akademik kurallar](https://github.com/Iuppitter/ders-planlama/pull/35)
- [36: P3-11 AI girdi/çıktı ve mahremiyet tasarımı](https://github.com/Iuppitter/ders-planlama/pull/36)
- [37: P3-05 Proje planı ve risk kaydı](https://github.com/Iuppitter/ders-planlama/pull/37)
- [38: P3-05.1 Next.js proje iskeleti](https://github.com/Iuppitter/ders-planlama/pull/38)
- [39: P3-04 ER diyagramı ve veri sözlüğü](https://github.com/Iuppitter/ders-planlama/pull/39)
- [40: P3-07 Prisma şeması, migration ve örnek veri](https://github.com/Iuppitter/ders-planlama/pull/40)
- [41: P3-10 Kural motoru](https://github.com/Iuppitter/ders-planlama/pull/41)
- [49: P3-13 AI öneri servisi](https://github.com/Iuppitter/ders-planlama/pull/49)
- [54: P3-22.1 Demo senaryosu](https://github.com/Iuppitter/ders-planlama/pull/54)
- [55: P3-23 Katkı kontrolü](https://github.com/Iuppitter/ders-planlama/pull/55)

### Commit'ler

- [`bc5a360`](https://github.com/Iuppitter/ders-planlama/commit/bc5a360) P3-01 Paydaşlar ve kullanım senaryoları
- [`9669e52`](https://github.com/Iuppitter/ders-planlama/commit/9669e52) P3-02 FR/NFR ve kabul kriterleri
- [`5dd8c21`](https://github.com/Iuppitter/ders-planlama/commit/5dd8c21) P3-03 Örnek akademik kurallar
- [`9d9578b`](https://github.com/Iuppitter/ders-planlama/commit/9d9578b) P3-11 AI girdi/çıktı ve mahremiyet tasarımı
- [`e6ff18f`](https://github.com/Iuppitter/ders-planlama/commit/e6ff18f) P3-05 Proje planı ve risk kaydı
- [`bc61a65`](https://github.com/Iuppitter/ders-planlama/commit/bc61a65) P3-05.1 Next.js proje iskeleti
- [`2a8214e`](https://github.com/Iuppitter/ders-planlama/commit/2a8214e) P3-04 ER diyagramı ve veri sözlüğü
- [`bf80d76`](https://github.com/Iuppitter/ders-planlama/commit/bf80d76) P3-04 ER diyagramı görseli
- [`7e8cbcb`](https://github.com/Iuppitter/ders-planlama/commit/7e8cbcb) P3-07 Prisma şeması, migration ve örnek veri
- [`e68cbea`](https://github.com/Iuppitter/ders-planlama/commit/e68cbea) P3-10 Kural motoru
- [`6de7bc0`](https://github.com/Iuppitter/ders-planlama/commit/6de7bc0) P3-13 AI öneri servisi

## Analist (`alitekce2005`)

### Bitirdiği işler

- [P3-15 Öneri geçmişi](https://github.com/Iuppitter/ders-planlama/issues/19)
- [P3-15.1 Danışman değerlendirmesi](https://github.com/Iuppitter/ders-planlama/issues/20)
- [P3-19.1 FR/AC/test eşleştirmesi](https://github.com/Iuppitter/ders-planlama/issues/26)

### PR'lar

- [45: P3-15.1 Danışman değerlendirmesi API'si ve testleri](https://github.com/Iuppitter/ders-planlama/pull/45)
- [46: P3-19.1 FR/AC/test eşleştirmesi ve AC-11 testi](https://github.com/Iuppitter/ders-planlama/pull/46)
- [47: P3-15 Öneri geçmişi API'si ve testleri](https://github.com/Iuppitter/ders-planlama/pull/47)
- [48: P3-15 Öneri kararı API'si ve testleri](https://github.com/Iuppitter/ders-planlama/pull/48)
- [52: P3-19.1 Test eşleştirmesini tamamla](https://github.com/Iuppitter/ders-planlama/pull/52)

### Commit'ler

- [`f37652e`](https://github.com/Iuppitter/ders-planlama/commit/f37652e) P3-15.1 Danışman değerlendirmesi API'si ve testleri
- [`4c3c06f`](https://github.com/Iuppitter/ders-planlama/commit/4c3c06f) P3-19.1 FR/AC/test eşleştirmesi ve AC-11 testi
- [`074b0e1`](https://github.com/Iuppitter/ders-planlama/commit/074b0e1) P3-15 Öneri geçmişi API'si ve testleri
- [`974b909`](https://github.com/Iuppitter/ders-planlama/commit/974b909) P3-15 Öneri kararı API'si ve testleri
- [`b3278d8`](https://github.com/Iuppitter/ders-planlama/commit/b3278d8) P3-19.1 Test eşleştirmesini tamamla

## Test/Kalite (`fatih-software`)

### Bitirdiği işler

- [P3-03.1 Test veri seti](https://github.com/Iuppitter/ders-planlama/issues/4)
- [P3-05.2 PR’larda otomatik kontrol](https://github.com/Iuppitter/ders-planlama/issues/8)
- [P3-08 Öğrenci, ders, dönem ve plan API’si](https://github.com/Iuppitter/ders-planlama/issues/12)
- [P3-12 Bütünleşik erken test](https://github.com/Iuppitter/ders-planlama/issues/16)
- [P3-16 AI önerisinin kurallarla denetimi](https://github.com/Iuppitter/ders-planlama/issues/22)
- [P3-17 AI değerlendirme vakaları](https://github.com/Iuppitter/ders-planlama/issues/23)
- [P3-19 Uçtan uca kabul testleri](https://github.com/Iuppitter/ders-planlama/issues/25)
- [P3-20 Güvenlik ve gizlilik kontrolü](https://github.com/Iuppitter/ders-planlama/issues/27)

### PR'lar

- [42: P3-03.1 Test veri seti](https://github.com/Iuppitter/ders-planlama/pull/42)
- [43: P3-08 Öğrenci, ders, dönem ve plan API’si](https://github.com/Iuppitter/ders-planlama/pull/43)
- [44: P3-05.2 PR’larda otomatik kontrol](https://github.com/Iuppitter/ders-planlama/pull/44)
- [50: P3-16 AI önerisinin kurallarla denetimi](https://github.com/Iuppitter/ders-planlama/pull/50)
- [51: P3-17 AI değerlendirme vakaları](https://github.com/Iuppitter/ders-planlama/pull/51)
- [53: P3-12, P3-19 ve P3-20: Bütünleşik test, uçtan uca kabul testleri ve güvenlik kontrolü](https://github.com/Iuppitter/ders-planlama/pull/53)

### Commit'ler

- [`542ecb0`](https://github.com/Iuppitter/ders-planlama/commit/542ecb0) P3-03.1 Sentetik kural test veri seti
- [`d69a6cf`](https://github.com/Iuppitter/ders-planlama/commit/d69a6cf) P3-08 Ogrenci, ders, donem ve plan CRUD API'si ve testleri
- [`8a09d4c`](https://github.com/Iuppitter/ders-planlama/commit/8a09d4c) P3-05.2 PR'larda otomatik test ve gizli anahtar taramasi
- [`d4573c2`](https://github.com/Iuppitter/ders-planlama/commit/d4573c2) P3-16 AI önerisinin kurallarla denetimi (AC-05)
- [`0fba59f`](https://github.com/Iuppitter/ders-planlama/commit/0fba59f) P3-17 AI değerlendirme vakaları ve otomatik testleri (#23)
- [`100dd4c`](https://github.com/Iuppitter/ders-planlama/commit/100dd4c) P3-12, P3-19 ve P3-20: bütünleşik test, kabul testleri ve güvenlik kontrolü

## Dokümantasyon/Sunum (`rtsar07`)

### Bitirdiği işler

- [P3-06 Wireframe ve ekran akışı](https://github.com/Iuppitter/ders-planlama/issues/9)
- [P3-06.1 Arayüz iskeleti](https://github.com/Iuppitter/ders-planlama/issues/10)
- [P3-09 Akademik geçmiş ve plan ekranları](https://github.com/Iuppitter/ders-planlama/issues/13)
- [P3-14 Öneri, gerekçe ve geri bildirim ekranı](https://github.com/Iuppitter/ders-planlama/issues/18)
- [P3-15.2 Danışman ekranı](https://github.com/Iuppitter/ders-planlama/issues/21)
- [P3-18 AI akışı ve ekran belgesi](https://github.com/Iuppitter/ders-planlama/issues/24)
- [P3-21 README ve kullanıcı kılavuzu](https://github.com/Iuppitter/ders-planlama/issues/28)
- [P3-22 Grup raporu ve sunum](https://github.com/Iuppitter/ders-planlama/issues/29)

### PR'lar

PR yok; dosyalar doğrudan `main` dalına yüklendi.

### Commit'ler

- [`1e1f8b7`](https://github.com/Iuppitter/ders-planlama/commit/1e1f8b7) Ekran taslakları (P3-06)
- [`d68d027`](https://github.com/Iuppitter/ders-planlama/commit/d68d027) Sayfalar ve genel stil (P3-06.1)
- [`d12101c`](https://github.com/Iuppitter/ders-planlama/commit/d12101c) Ekran biçimlendirme yardımcıları
- [`018cbf3`](https://github.com/Iuppitter/ders-planlama/commit/018cbf3) Uygulama kabuğu, öğrenci panosu ve ders seçimi ekranı (P3-06.1, P3-09)
- [`af34cc9`](https://github.com/Iuppitter/ders-planlama/commit/af34cc9) Ana sayfa ve stil güncellemesi
- [`0e3033e`](https://github.com/Iuppitter/ders-planlama/commit/0e3033e) Ders seçimi sayfası güncellemesi
- [`e874b5e`](https://github.com/Iuppitter/ders-planlama/commit/e874b5e) AI öneri ekranı (P3-14)
- [`6d0c538`](https://github.com/Iuppitter/ders-planlama/commit/6d0c538) Biçimlendirme yardımcıları güncellemesi
- [`6a3aa40`](https://github.com/Iuppitter/ders-planlama/commit/6a3aa40) Stil güncellemesi
- [`eedee7d`](https://github.com/Iuppitter/ders-planlama/commit/eedee7d) AI öneri sayfası güncellemesi
- [`ad29288`](https://github.com/Iuppitter/ders-planlama/commit/ad29288) Danışman ekranı (P3-15.2)
- [`4f17ba7`](https://github.com/Iuppitter/ders-planlama/commit/4f17ba7) Danışman sayfası güncellemesi
- [`a55fdfc`](https://github.com/Iuppitter/ders-planlama/commit/a55fdfc) Stil güncellemesi
- [`860c9b8`](https://github.com/Iuppitter/ders-planlama/commit/860c9b8) Kullanıcı kılavuzu (P3-18)
- [`6c9b659`](https://github.com/Iuppitter/ders-planlama/commit/6c9b659) Ekran görüntüleri (P3-18)
- [`cd7159e`](https://github.com/Iuppitter/ders-planlama/commit/cd7159e) README (P3-21)
- [`723af79`](https://github.com/Iuppitter/ders-planlama/commit/723af79) Kullanıcı kılavuzu güncellemesi (P3-21)
- [`5911845`](https://github.com/Iuppitter/ders-planlama/commit/5911845) README güncellemesi (P3-21, P3-22)
- [`11f3d9d`](https://github.com/Iuppitter/ders-planlama/commit/11f3d9d) Sonuç raporu ve sunum planı (P3-22)
- [`8ee370f`](https://github.com/Iuppitter/ders-planlama/commit/8ee370f) Kullanıcı kılavuzu güncellemesi
- Yeniden yükleme öncesi silmeler: [`2b302c4`](https://github.com/Iuppitter/ders-planlama/commit/2b302c4), [`69e6c63`](https://github.com/Iuppitter/ders-planlama/commit/69e6c63), [`5fbbe26`](https://github.com/Iuppitter/ders-planlama/commit/5fbbe26), [`ba7522d`](https://github.com/Iuppitter/ders-planlama/commit/ba7522d), [`e3c5cfb`](https://github.com/Iuppitter/ders-planlama/commit/e3c5cfb), [`70e891a`](https://github.com/Iuppitter/ders-planlama/commit/70e891a), [`948d2be`](https://github.com/Iuppitter/ders-planlama/commit/948d2be), [`6c2a916`](https://github.com/Iuppitter/ders-planlama/commit/6c2a916), [`9c235ab`](https://github.com/Iuppitter/ders-planlama/commit/9c235ab), [`70223ff`](https://github.com/Iuppitter/ders-planlama/commit/70223ff), [`d712df3`](https://github.com/Iuppitter/ders-planlama/commit/d712df3), [`8859025`](https://github.com/Iuppitter/ders-planlama/commit/8859025), [`51ae302`](https://github.com/Iuppitter/ders-planlama/commit/51ae302), [`e56b3af`](https://github.com/Iuppitter/ders-planlama/commit/e56b3af), [`27b5642`](https://github.com/Iuppitter/ders-planlama/commit/27b5642)
