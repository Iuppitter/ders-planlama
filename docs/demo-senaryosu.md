# Demo senaryosu

İş: P3-22.1. Süre yaklaşık 10 dakikadır. Bütün öğrenciler, dersler ve kurallar varsayımsaldır.

Demo tek bir öğrencinin planını baştan sona izler: plan kurulur, kural motoru denetler, AI öneri verir, öğrenci karar verir, danışman onaylar.

## Hazırlık

Demodan bir gün önce ve sunumdan 15 dakika önce yapılır. Komutlar proje klasöründe çalışır; `.env` dosyasında `GEMINI_API_KEY` dolu olmalıdır.

```bash
npm run db:sifirla
npm run build
npm start
```

`npm run db:sifirla` yerel veri tabanını siler ve örnek veriyi yeniden yükler.

İkinci bir terminalde aynı uygulama AI anahtarı olmadan açılır. AI kesintisi bu adreste gösterilir:

```bash
GEMINI_API_KEY= npm start -- -p 3001
```

- [ ] http://localhost:3000 ve http://localhost:3001 açılıyor.
- [ ] [AI Studio](https://aistudio.google.com)'da günlük kota dolmamış.
- [ ] `ornek-ogrenci-1` için plan yok, `ornek-ogrenci-2` planı "Düzeltme istendi" durumunda.
- [ ] Tarayıcı yakınlaştırması arka sıradan okunacak kadar büyük; bildirimler kapalı.
- [ ] `.env` dosyası ekranda açık değil.

## Akış

Anlatan sütunu öneridir; herkes kendi yazdığı bölümü anlatır.

| No | Süre | Ekran | Yapılacak | Görülecek | Anlatan |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 dk | Öğrenci Panosu, `ornek-ogrenci-1` | Hedefi göster. Hedefi silip "Profili kaydet"e bas, sonra sayfayı yenile. | Boş hedef reddedilir, eski hedef yerinde durur. | Dokümantasyon/Sunum |
| 2 | 1 dk | Ders Seçimi | ORN201, ORN203 ve ORN202'yi ekle. | K-01: ORN202 için önce ORN103 geçilmeli. | Analist |
| 3 | 1 dk | Ders Seçimi | ORN202'yi çıkar. ORN103, ORN204, ORN205 ve ORN206'yı ekle. | K-02: Plan 32 AKTS, sınır 30 AKTS. | Analist |
| 4 | 1 dk | Ders Seçimi | Yalnızca ORN201 ve ORN203'ü bırak, "Planı kaydet"e bas, sayfayı yenile. | İhlal kalmaz; plan 11 AKTS ile veri tabanından geri gelir. | Analist |
| 5 | 2 dk | AI Önerileri | "Yeni öneri al"a bas. Bir öneriyi kabul et, birini reddet, sayfayı yenile. | Gerekçe, dayanak ve tavsiye etiketi görünür. Kabul edilen ders plana girer, kararlar geçmişte kalır. | Lider |
| 6 | 1 dk | AI Önerileri, `ornek-ogrenci-2` | ORN999 önerisini göster. | K-04: Ders katalogda yok; "Plana ekle" düğmesi kapalı. | Test/Kalite |
| 7 | 1 dk | http://localhost:3001/oneriler, `ornek-ogrenci-1` | "Yeni öneri al"a bas, sonra "Elle planlamaya dön"ü aç. | "Öneri servisi şu anda kapalı." Plan değişmez, elle planlama çalışır. | Test/Kalite |
| 8 | 2 dk | Ders Seçimi, sonra Danışman | Planı incelemeye gönder. Danışman olarak yorum yazıp düzeltme iste; öğrenci panosunda yorumu göster. Planı yeniden gönder ve onayla. | Yorum ve karar öğrenciye görünür; plan "Onaylandı" olur. | Dokümantasyon/Sunum |

6. adımda şunu söyleyin: "Bu öneri elle yazılmış örnek kayıttır, gerçek modelden gelmedi. Modelin yanlış ders önerdiği durumu her seferinde gösterebilmek için kullanıyoruz."

7. adımdaki uygulama aynı veri tabanını kullanır. Aynı planın orada da görünmesi, verinin tarayıcıda değil veri tabanında durduğunu gösterir.

Gerçek modelin hangi dersleri önereceği önceden bilinmez. 5. adımda ders kodu söz vermeyin; ekrandaki gerekçeyi okuyun.

## Yedek akış

Hiçbir durumda kayıtlı öneri canlıymış gibi gösterilmez; kayıtlı olduğu söylenir.

| Durum | Yapılacak |
| --- | --- |
| AI hata verir, kota dolar veya internet gider | Hata mesajını AC-06'nın canlı örneği olarak gösterin ve 7. adımı atlayın. `ornek-ogrenci-2`'ye geçin; kayıtlı ORN206 önerisini kabul edip geçmişi gösterin. 8. adımı bu öğrencinin planıyla yapın. |
| AI bütün önerileri kurala aykırı verir | Kırmızı uyarıları gösterin: kural motoru işini yapıyor. "Düzenle" ile uygun bir ders seçin. |
| AI boş liste döner | Mesajı gösterin, `ornek-ogrenci-2`'deki kayıtlı öneriyle sürdürün. |
| Veri bozulur veya adımlar karışır | Uygulamayı durdurun, `npm run db:sifirla` ve `npm start` çalıştırın, 4. adımdan sürdürün. |
| Bilgisayar veya projeksiyon çalışmaz | Kurulu ikinci bilgisayara geçin. O da yoksa [ekran görüntüleriyle](ekran-goruntuleri/) anlatın. |

## Prova kaydı

Provada bütün adımlar gerçek AI anahtarıyla baştan sona yapılır. Yedek akışın ilk satırı da denenir.

| Tarih | Katılanlar (rol) | Süre | Gerçek AI önerisi alındı mı? | Yedek akış denendi mi? | Düzeltilecekler |
| --- | --- | --- | --- | --- | --- |
| 30.12.2026 | Lider | 8 dk (7. adım ayrıca denendi) | Evet, `gemini-3.5-flash-lite` ([ekran görüntüsü](ekran-goruntuleri/prova-ai-onerisi.png)) | Evet, AI kapalı kopyada | Sunumdan önce 3001 adresindeki kopya da başlatılmalı |
