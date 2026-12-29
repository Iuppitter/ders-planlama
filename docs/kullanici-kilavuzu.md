# Kullanıcı Kılavuzu ve Yapay Zekâ Şeffaflık Notu

Bu kılavuz, **Ders Planlama** uygulamasının nasıl kullanıldığını, yapay zekâ önerisi istenirken **hangi verilerin gönderildiğini**, **hangi verilerin gönderilmediğini** ve sistemin **sınırlarını** açıklar.

> **Önemli uyarı:** Bu uygulamadaki bütün öğrenciler, danışmanlar, dersler ve kurallar varsayımsaldır (sentetiktir). Yapay zekâ önerileri ve danışman onayları **resmî akademik danışmanlık veya ders kaydı onayı değildir.**

## Hızlı başlangıç

1. [README](../README.md) dosyasındaki adımlarla uygulamayı kurup `npm run dev` ile `http://localhost:3000` adresinde açın.
2. Üst menüden (mobilde alt sekme çubuğundan) dört ana ekran arasında geçiş yapın:
   - **Öğrenci Panosu** (`/`)
   - **Ders Seçimi** (`/ders-secimi`)
   - **AI Önerileri** (`/oneriler`)
   - **Danışman** (`/danisman`)
3. Parolalı giriş yoktur; ekranlardaki seçicilerden örnek bir öğrenci (`ornek-ogrenci-1`, `ornek-ogrenci-2`) veya danışman (`ornek-danisman-1`) seçerek uygulamayı kullanırsınız. İlk açılışta `ornek-ogrenci-1` seçili gelir (planı boştur); hazır örnek planı, AI önerisini ve danışman yorumunu hemen görmek için seçiciden `ornek-ogrenci-2` kullanın.

---

## Ekranlar ve kullanım

### 1. Öğrenci Panosu (`/`)

![Öğrenci panosu masaüstü görünümü](ekran-goruntuleri/ogrenci-panosu-1280.png)

- **Örnek öğrenci seçimi:** Sağ üstten öğrenci seçtiğinizde profil bilgileri, dönem özeti ve ders listeleri güncellenir. Seçim URL parametresiyle (`?ogrenci=`) sayfa yenilense de korunur.
- **Profil ve hedef (`FR-01`):** Takma ad, seviye (1–8) ve akademik hedef (1–300 karakter) düzenlenip kaydedilir. Hedef alanı boş bırakılırsa kaydetme engellenir ve alanın yanında hata mesajı gösterilir.
- **Kişisel veri uyarısı:** Hedef alanına **adınızı, öğrenci numaranızı veya başka kişisel bilgilerinizi yazmayın.** AI önerisi istendiğinde bu metin Google Gemini servisine gönderilir.
- **Ders durumu (`FR-03`):** Tamamlanan (geçilen) dersler ve aktif dönem için planlanan dersler **ayrı listelerde** görünür; kalınan dersler ayrıca belirtilir.
- **Son danışman değerlendirmesi (`FR-10`):** Danışmanın kararı (`Onaylandı` / `Düzeltme istendi`), yorumu ve tarihi burada görünür.

### 2. Ders Seçimi ve Dönem Planı (`/ders-secimi`)

![Ders seçimi ve dönem planı masaüstü görünümü](ekran-goruntuleri/ders-secimi-1280.png)

- **Arama ve filtreleme:** Katalogda ders koduna veya adına göre arama yapabilir; uygunluk filtresiyle (`Tümü`, `Alınabilir`, `Planda`, `Ön koşul eksik`, `Geçildi`) listeyi daraltabilirsiniz.
- **Plan oluşturma (`FR-04`):** **`+ Ekle`** ve **`Çıkar`** düğmeleriyle dönem planınızı kurun. **`Planı kaydet`** düğmesine bastığınızda plan veri tabanına yazılır ve sayfa yenilendiğinde geri gelir (`AC-01`).
- **Canlı kural motoru (`FR-05`):** Kural motoru **yapay zekâ olmadan** her değişiklikte çalışır ve tüm ihlalleri Türkçe mesajla listeler:
  - **K-01 (Ön koşul):** Eksik ön koşul dersi varsa bildirilir.
  - **K-02 (AKTS sınırı):** Toplam AKTS dönem sınırını (ör. 30 AKTS) aşarsa ilerleme çubuğu kırmızıya döner ve sınır ile toplam birlikte yazar.
  - **K-03 (Ders tekrarı):** Daha önce geçilmiş veya planda çift bulunan dersler işaretlenir.
- **İncelemeye gönderme:** İhlal varken de taslak kaydedilip **`İncelemeye gönder`** düğmesiyle danışmana iletilebilir; ancak ihlal kalkmadan plan onaylanamaz. Onaylı bir planda ders değiştirilirse durum yeniden **`İncelemede`** olur.

### 3. AI Ders Önerileri ve Geçmiş (`/oneriler`)

![AI ders önerileri ve geçmişi masaüstü görünümü](ekran-goruntuleri/ai-onerileri-1280.png)

- **Öneri isteme:** Yapay zekâ yalnızca **`✦ Yeni öneri al`** düğmesine bastığınızda çağrılır. Seçili öğrenci/dönem için kayıtlı bir plan yoksa (ör. ilk açılışta `ornek-ogrenci-1`) düğme kapalıdır; önce `/ders-secimi` ekranından plan oluşturun veya hazır örnek öneriyi incelemek için `ornek-ogrenci-2` seçin.
- **Sabit tavsiye etiketi:** Her öneri ekranının üstünde ve her öneri kartının içinde şu kapatılamaz metin bulunur:
  > **Yapay zekâ tavsiyesi.** Resmî akademik danışmanlık kararının yerine geçmez. Son kararı siz verirsiniz.
- **Açıklanabilirlik (`NFR-06`):** Her öneri kartında dersin neden önerildiğini açıklayan **gerekçe** ve yararlanılan bilgi türünü gösteren **dayanak etiketleri** (`HEDEF`, `TAMAMLANAN_DERSLER`, `PLAN_KISITLARI`) yer alır.
- **Kural denetimi kilidi (`NFR-04`):** Kural motorundan geçmeyen öneriler (ör. katalogda olmayan `ORN999` · `K-04` veya ön koşulu eksik dersler) kırmızı **`✕ Kurallara uymuyor`** rozetiyle işaretlenir ve **`Plana ekle (kapalı)`** düğmesi devre dışı bırakılır.
- **Öğrenci kararı (`FR-07`):** Her öneri için tek bir karar verilir:
  - **✓ Kabul et:** Önerilen dersi (kurallardan geçiyorsa) plana ekler.
  - **✎ Düzenle:** Katalogdan başka bir ders seçip plana eklemenizi sağlar.
  - **✕ Reddet:** Öneriyi reddeder; plan değişmez.
- **Öneri geçmişi (`FR-08`):** Özet, gerekçe, model sürümü, istem sürümü, tarih ve verilen kararlar sağ panelde en yeni üstte saklanır.

### 4. Danışman Değerlendirme Paneli (`/danisman`)

![Danışman değerlendirme paneli masaüstü görünümü](ekran-goruntuleri/danisman-ekrani-1280.png)

- **Plan kuyruğu:** Sol panelden (mobilde üstteki açılır listeden) öğrenci planları durumlarına göre filtrelenip seçilir.
- **Tam görünüm:** Seçili öğrencinin ders geçmişi, plandaki dersleri, AKTS toplamı, canlı kural motoru sonucu ve salt okunur AI öneri geçmişi tek ekranda incelenir.
- **Karar verme (`FR-10`):** Yalnızca **`İncelemede`** durumundaki planlar değerlendirilebilir.
  - **`✓ Onayla`:** Planda en az bir ders varsa ve kural ihlali yoksa çalışır; yorum isteğe bağlıdır. Kural ihlali varsa düğme kapalıdır ve sunucu da isteği reddeder (`AC-16`).
  - **`▲ Düzeltme iste`:** Yorum alanı (1–500 karakter) zorunludur; boş yorumla istek reddedilir (`AC-14`).
- **Yetki ve sorumluluk notu:** Onay ve düzeltme isteği yalnızca danışman rolüyle çalışır (`AC-15`). Eski değerlendirmeler silinmez; ekranda *"Bu onay örnek uygulama içinde geçerlidir, resmî ders kaydı onayı değildir."* notu sabit olarak durur.

### Mobil (360 px) görünüm

Tüm ekranlar 360 px genişlikte yatay kaydırma olmadan çalışır; gezinme alt çubuktaki 4 sekmeyle yapılır (`Pano`, `Ders Seç`, `AI Öneri`, `Danışman`).

![Öğrenci panosu ve ders seçimi mobil görünümü](ekran-goruntuleri/ogrenci-ve-ders-secimi-mobil-360.png)

![Danışman değerlendirme ekranı mobil görünümü](ekran-goruntuleri/danisman-mobil-360.png)

---

## Yapay zekâya hangi veriler gider?

Öneri istendiğinde sunucu (`src/lib/ai/girdi.ts`), AI servisine **yalnızca şu 4 alanı** gönderir:

| Gönderilen alan | İçerik | Neden gerekli? |
| --- | --- | --- |
| `hedef` | Öğrencinin yazdığı hedef metni (1–300 karakter) | Önerilerin akademik hedefle örtüşmesi |
| `tamamlananDersler` | Plan döneminden önce geçilen derslerin `kod` ve `ad` bilgisi | Öğrencinin hazır olduğu konuları bilmek |
| `alinabilecekDersler` | Kural motorundan geçen aday derslerin `kod`, `ad`, `akts` ve `onKosulOlduguDersler` alanları | Önerinin alınabilir katalogla sınırlanması |
| `planKisitlari` | Dönemin `aktsSiniri` ve planda kalan `kalanAkts` değeri | Önerinin dönem yüküne sığması |

### Gönderilmeyen bilgiler

Aşağıdaki bilgiler AI servisine **hiçbir zaman gönderilmez**:

- Takma ad (`takmaAd`) ve seviye/yarıyıl (`seviye`)
- Veri tabanı kimlik numaraları (`id`)
- Ders notları ve kalınan/devam edilen dersler
- Danışman değerlendirmeleri ve yorumları
- Önceki AI önerileri ve öğrenci kararları
- Diğer öğrencilerin verileri

### Saklanan ve saklanmayan bilgiler

| Veri tabanında saklanır | Saklanmaz |
| --- | --- |
| Öneri özeti, uyarılar, ders kodu ve gerekçe | Gönderilen istemin (prompt) tam metni |
| Dayanak türleri ve kural denetimi ihlalleri | AI servisinin ham JSON yanıtı |
| Öğrencinin kararı ve düzenlediyse seçtiği ders | `GEMINI_API_KEY` anahtarı |
| Model adı, istem sürümü ve tarih | Şemaya uymadığı için reddedilen yanıtlar |

---

## Yapay zekânın sınırları ve güvenlik önlemleri

Aşağıdaki değerler doğrudan sunucu kodundan (`src/lib/ai/`) alınmıştır:

- **Karar verici değildir:** AI yalnızca tavsiye üretir. Bir dersin plana girip giremeyeceğine deterministik kural motoru (`K-01`, `K-02`, `K-03`, `K-04`) karar verir. AI bir kuralı değiştiremez, atlayamaz veya plana kendisi ders ekleyemez.
- **Model ve saklama ayarı:** Varsayılan model `gemini-3.5-flash-lite` (`GEMINI_MODEL` ile değiştirilebilir), istem sürümü `1`'dir. Gemini isteğinde `store: false` gönderilir.
- **Günlük çağrı sınırı:** Uygulama genelinde Türkiye saatine göre **günde en fazla 50 çağrı** yapılır (`src/lib/ai/cagri-siniri.ts`). Başarısız çağrılar da bellek içi sayaçtan düşülür.
- **Zaman aşımı ve çıktı sınırları:** İstekler **20 saniye** içinde yanıt vermezse kesilir. Bir yanıtta en fazla **6 öneri** ve **5 uyarı** kabul edilir; yanıt Zod şemasıyla doğrulanmadan ekrana gelmez.
- **Komut enjeksiyonu koruması:** `hedef` alanı sistem isteminde açıkça *yalnızca veri* olarak tanımlanır; içinde talimat geçse bile uygulanmaması istenir. Model yanıltılsa bile kural motoru geçersiz dersi durdurur.
- **Bilinen içerik sınırları:**
  - Dil modeli aynı girdiye farklı zamanlarda farklı öneriler verebilir.
  - Kural motoru **dersi** denetler, ancak **gerekçe metninin akademik doğruluğunu** denetleyemez.
  - Ders saatleri ve kontenjan bilgisi veri modelinde yoktur; bu yüzden saat çakışması (`K-05`) denetlenmez.
  - Ücretsiz katman kullanım koşulları gereği gerçek kişisel veri yazılmamalıdır.
- **Anahtar gizliliği:** `GEMINI_API_KEY` yalnızca sunucudaki `.env` dosyasındadır; tarayıcıya veya GitHub reposuna gönderilmez.

---

## Hata durumlarında ne olur?

Hiçbir AI hatası mevcut dönem planınızı değiştirmez. Her durumda **`← Elle planlamaya dön`** bağlantısıyla planınızı elle kurmaya devam edebilirsiniz (`FR-09`, `AC-06`).

| Hata türü | HTTP | Kullanıcının gördüğü mesaj |
| --- | --- | --- |
| `KAPALI` (anahtar eksik/geçersiz veya model kapalı) | 503 | *Öneri servisi şu anda kapalı.* |
| `ULASILAMIYOR` (bağlantı hatası / 20 sn zaman aşımı) | 503 | *Öneri servisine şu anda ulaşılamıyor. Planınızı elle kurmaya devam edebilirsiniz.* |
| `SINIR_DOLDU` (kota veya günlük 50 çağrı sınırı) | 429 | *Bugünkü öneri sınırı doldu. Planınızı elle kurabilirsiniz.* |
| `GECERSIZ_YANIT` (şemaya uymayan AI yanıtı) | 502 | *Geçerli bir öneri üretilemedi. Yeniden deneyebilirsiniz.* |

---

## İlgili belgeler

- [AI girdi, çıktı ve mahremiyet tasarımı](analiz/04-ai-tasarimi.md)
- [Örnek akademik kurallar](analiz/03-ornek-kurallar.md)
- [Gereksinimler ve kabul kriterleri](analiz/02-gereksinimler.md)
- [Ekran taslakları (wireframe)](ekran-taslaklari.md)
- [Risk kaydı](risk-kaydi.md)
