# Gereksinimler ve kabul kriterleri

İş: P3-02

On fonksiyonel gereksinimin her biri en az bir ölçülebilir kabul testine bağlıdır. AC-01 ile AC-08 teknik şartnameden gelir; AC-09 ile AC-17 ekibin eklediği testlerdir. Hangi testin hangi gereksinimi doğruladığı [test eşleştirmesinde](05-test-eslestirmesi.md) yazar.

## Fonksiyonel gereksinimler

| No | Gereksinim | Kabul testi |
| --- | --- | --- |
| FR-01 | Öğrenci takma ad, hedef ve seviyeden oluşan profilini oluşturur ve düzenler. | AC-09 |
| FR-02 | Ders, dönem, AKTS ve ön koşul bilgileri eklenir, listelenir, güncellenir ve silinir. Değişikliği danışman rolü yapar, öğrenci yalnızca okur. | AC-10 |
| FR-03 | Öğrenci tamamladığı ve planladığı dersleri ayrı listelerde görür. | AC-11 |
| FR-04 | Öğrenci bir dönem için plan kurar, kaydeder ve yeniden açar. | AC-01 |
| FR-05 | Deterministik kural motoru ön koşulu, en fazla AKTS’yi ve ders tekrarını AI kullanmadan denetler. | AC-02, AC-03, AC-12 |
| FR-06 | AI, öğrencinin hedefi ve kayıtlarına göre gerekçeli ders önerisi üretir. | AC-04, AC-05 |
| FR-07 | Öneri açıkça tavsiye olarak gösterilir; öğrenci kabul eder, düzenler veya reddeder. | AC-13 |
| FR-08 | Öneri, gerekçe, model sürümü ve öğrenci kararı saklanır. | AC-07 |
| FR-09 | Öneri üretilemediğinde kullanıcı bilgilendirilir ve elle planlama sürer. | AC-06 |
| FR-10 | Danışman planı ve geçmişi görür; onaylar, düzeltme ister ve yorum yazar. Öğrenci kararı ve yorumu görür. | AC-14, AC-15, AC-16, AC-17 |

## AI önerisi ile kural denetimi

Kural denetimi karar verir, AI yalnızca tavsiye eder. İkisi ayrı bileşendir ve kural motoru AI olmadan çalışır.

| Konu | AI önerisi | Kural denetimi |
| --- | --- | --- |
| Cevapladığı soru | Hedefe hangi ders daha uygun? | Bu ders bu plana girebilir mi? |
| Yöntem | Dil modeli; aynı girdide farklı sonuç verebilir | Sabit kurallar; aynı girdide hep aynı sonucu verir |
| Ne zaman çalışır | Yalnızca öğrenci düğmeye basınca | Plan her değiştiğinde, öneri geldiğinde ve onay anında |
| Çıktısı | Ders önerisi, gerekçe, uyarı | İhlal listesi veya boş liste |
| Bağlayıcılığı | Yok; öğrenci reddedebilir | Var; ihlalli plan onaylanamaz, ihlalli öneri plana eklenemez |
| Servis kapalıyken | Çalışmaz, hata mesajı gösterilir | Çalışmaya devam eder |

AI bir kuralı değiştiremez, atlayamaz veya bir planı “uygun” ilan edemez.

## Plan durumları ve danışman değerlendirmesi

Bir plan dört durumdan birindedir: Taslak, İncelemede, Düzeltme istendi, Onaylandı.

| Şu anki durum | İşlem | Yapan | Yeni durum | Koşul |
| --- | --- | --- | --- | --- |
| Taslak | İncelemeye gönder | Öğrenci | İncelemede | Planda en az bir ders var |
| İncelemede | Dersleri değiştir | Öğrenci | İncelemede | Yok |
| İncelemede | Onayla | Danışman | Onaylandı | Planda en az bir ders var, kural ihlali yok; yorum isteğe bağlı |
| İncelemede | Düzeltme iste | Danışman | Düzeltme istendi | Yorum zorunlu |
| Düzeltme istendi | Yeniden gönder | Öğrenci | İncelemede | Planda en az bir ders var |
| Onaylandı | Dersleri değiştir | Öğrenci | İncelemede | Yok |

- Tabloda olmayan geçişler reddedilir.
- Kurallar onay anında sunucuda yeniden çalıştırılır; ekrandaki eski sonuca güvenilmez.
- Danışman yorumu 1 ile 500 karakter arasındadır. Karar, yorum ve tarih birlikte saklanır; eski değerlendirmeler silinmez.
- Ekranda şu not yer alır: “Bu onay örnek uygulama içinde geçerlidir, resmî ders kaydı onayı değildir.”

## Fonksiyonel olmayan gereksinimler

| No | Gereksinim | Ölçüt |
| --- | --- | --- |
| NFR-01 | Mobil ve masaüstü uyumlu arayüz | 360 ve 1280 piksel genişlikte yatay kaydırma olmadan bütün işlemler yapılabilir; her form alanının görünür etiketi vardır. |
| NFR-02 | Anahtar gizliliği | API anahtarı istemci paketinde, repoda ve repo geçmişinde bulunmaz; tarama her PR’da çalışır. |
| NFR-03 | Gerçek öğrenci verisi kullanılmaması | Örnek verilerin tamamı sentetiktir; ad, öğrenci numarası ve e-posta alanı yoktur. |
| NFR-04 | AI çıktısının denetlenmesi | Kural motorundan geçmeyen hiçbir AI önerisi plana eklenemez. |
| NFR-05 | AI kesintisinde çalışma | AI kapalıyken AC-01, AC-02 ve AC-03 geçer. |
| NFR-06 | Açıklanabilirlik | Her öneride bir gerekçe ve yararlanılan bilgi türü (hedef, tamamlanan dersler, plan kısıtları) gösterilir. |

## Kabul testleri

Testlerdeki dersler ve öğrenci [“Örnek akademik kurallar”](03-ornek-kurallar.md) belgesindedir.

### Şartnameden gelenler

| No | Adım | Beklenen sonuç |
| --- | --- | --- |
| AC-01 | Öğrenci ORN201 ve ORN203 ile plan kurar, kaydeder ve sayfayı yeniler. | Aynı iki ders planda görünür. |
| AC-02 | Öğrenci ORN103’ü geçmeden ORN202’yi ekler. | Ön koşul ihlali, eksik dersin adıyla gösterilir. |
| AC-03 | Öğrenci sınırı 30 olan döneme toplam 32 AKTS ekler. | Plan işaretlenir; toplam ve sınır birlikte yazar. 30 AKTS’lik plan işaretlenmez. |
| AC-04 | Hedefi girilmiş öğrenci öneri ister. | En az bir öneri gelir; gerekçesi öğrencinin hedefine veya derslerine değinir. |
| AC-05 | Kayıtlı sahte AI yanıtı katalogda olmayan bir ders ve ön koşulu eksik bir ders önerir. | İki öneri de nedeniyle işaretlenir ve plana eklenemez. |
| AC-06 | AI servisi kapalıyken öğrenci öneri ister, ardından elle ders ekler. | Hata mesajı görünür, plan bozulmaz, ders eklenip kaydedilir. |
| AC-07 | Öğrenci bir öneriye karar verir ve sayfayı yeniler. | Öneri, gerekçe, model sürümü ve karar geçmişte görünür. |
| AC-08 | Repo boş bir klasöre indirilir ve README izlenir. | Uygulama örnek veriyle açılır; anahtar taraması bulgu vermez. |

### Ekibin ekledikleri

| No | Gereksinim | Adım | Beklenen sonuç |
| --- | --- | --- | --- |
| AC-09 | FR-01 | Öğrenci hedefini değiştirir, kaydeder ve sayfayı yeniler; sonra hedefi boş bırakıp kaydetmeyi dener. | Yeni hedef korunur; boş hedef kaydedilmez ve alanın yanında hata görünür. |
| AC-10 | FR-02 | Danışman rolüyle bir ders eklenir, okunur, güncellenir ve silinir; aynı istekler öğrenci rolüyle yinelenir. | Danışmanın dört işlemi de çalışır; öğrenci yalnızca okuyabilir, diğerleri yetki hatası verir. |
| AC-11 | FR-03 | Üç dersi geçmiş ve planında iki ders olan öğrencinin ders durumu açılır. | Üç ders “tamamlanan”, iki ders “planlanan” listesinde görünür. |
| AC-12 | FR-05 | Öğrenci geçtiği dersi plana ekler; sonra planda olan bir dersi ikinci kez ekler. | İki durumda da tekrar ihlali gösterilir. |
| AC-13 | FR-07 | Öğrenci bir öneriyi kabul eder, birini düzenler, birini reddeder. | Üçünde de tavsiye etiketi görünür; kabul edilen ve düzenlenen dersler plana girer, reddedilen girmez. |
| AC-14 | FR-10 | Danışman bir planı onaylar; başka bir planda yorum yazarak düzeltme ister. | Durumlar “Onaylandı” ve “Düzeltme istendi” olur; öğrenci kararı ve yorumu görür. Yorumsuz düzeltme isteği reddedilir. |
| AC-15 | FR-10 | Öğrenci rolüyle onay isteği doğrudan API’ye gönderilir. | Yetki hatası döner, plan durumu değişmez. |
| AC-16 | FR-10 | Danışman 32 AKTS’lik planı onaylamayı dener. | Onay reddedilir, ihlal gösterilir, plan “İncelemede” kalır. |
| AC-17 | FR-10 | Öğrenci onaylı plandan bir ders çıkarır. | Plan “İncelemede” durumuna döner; önceki onay geçmişte kalır. |

## Veri modeline etkisi

Bu gereksinimler, şartnamedeki önerilen veri modeline şunların eklenmesini gerektirir. Son karar ER diyagramı işinindir (P3-04).

- Plan durumu dört değerlidir.
- Danışman değerlendirmesi ayrı tabloda durur: plan, karar, yorum, tarih.
- Ön koşul, ders ile ders arasında ayrı bir tablodur; bir dersin birden çok ön koşulu olabilir.
- Dönemin en fazla AKTS değeri dönem kaydında tutulur.
- AI önerisindeki her dersin kodu, gerekçesi ve kural sonucu ayrı satırda saklanır.

## MVP dışında kalanlar

Parolalı giriş, bildirim, PWA, canlı adreste yayın, danışmanın dersleri değiştirmesi ve ders saati çakışmasının kodlanması MVP dışındadır.
