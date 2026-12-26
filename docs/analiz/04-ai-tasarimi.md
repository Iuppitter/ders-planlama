# AI girdi, çıktı ve mahremiyet tasarımı

İş: P3-11

AI servisine yalnızca dört bilgi türü gider: hedef, tamamlanan dersler, alınabilecek dersler ve plan kısıtları. Dönen her öneri kural motorundan geçer ve ekranda tavsiye olarak etiketlenir.

## Akış

1. Öğrenci “Öneri al” düğmesine basar. AI başka hiçbir zaman çağrılmaz.
2. Sunucu, alınabilecek dersleri kural motoruyla bulur. Planda zaten olan dersler çıkarılır.
3. Sunucu izinli alanlardan girdiyi kurar ve AI servisine gönderir.
4. Yanıtın biçimi denetlenir. Biçime uymayan yanıt hiç gösterilmez.
5. Her öneri kural motorundan yeniden geçer (K-01, K-02, K-03, K-04).
6. Öneriler gerekçe, uyarı ve tavsiye etiketiyle gösterilir ve kaydedilir.
7. Öğrenci kabul eder, düzenler veya reddeder. Plana eklemeden önce kurallar bir kez daha çalışır.

## Gönderilen alanlar

| Alan | İçerik | Neden gerekli |
| --- | --- | --- |
| `hedef` | Öğrencinin yazdığı hedef, en fazla 300 karakter | Önerinin hedefe uyması (AC-04) |
| `tamamlananDersler` | Geçilen derslerin kodu ve adı | Öğrencinin hazır olduğu konuları bilmek |
| `alinabilecekDersler` | Kod, ad, AKTS ve bu dersin ön koşulu olduğu dersler | Önerinin izinli katalogla sınırlanması |
| `planKisitlari` | Dönemin AKTS sınırı ve planda kalan AKTS | Önerinin döneme sığması |

**Gönderilmeyenler:** takma ad, seviye, kayıt numaraları, notlar ve kalınan dersler, danışman yorumları, eski öneriler, diğer öğrencilerin verileri.

Örnek girdi (planında ORN203 bulunan örnek öğrenci):

```json
{
  "hedef": "Veri ve yapay zekâ alanında ilerlemek",
  "tamamlananDersler": [
    { "kod": "ORN101", "ad": "Programlamaya Giriş" },
    { "kod": "ORN102", "ad": "Veri Yapıları" },
    { "kod": "ORN104", "ad": "Matematik I" }
  ],
  "alinabilecekDersler": [
    { "kod": "ORN103", "ad": "Ayrık Matematik", "akts": 5, "onKosulOlduguDersler": ["Algoritma Analizi"] },
    { "kod": "ORN201", "ad": "Veri Tabanı Sistemleri", "akts": 6, "onKosulOlduguDersler": [] },
    { "kod": "ORN204", "ad": "İşletim Sistemleri", "akts": 6, "onKosulOlduguDersler": [] },
    { "kod": "ORN205", "ad": "Olasılık ve İstatistik", "akts": 5, "onKosulOlduguDersler": ["Makine Öğrenmesi"] },
    { "kod": "ORN206", "ad": "Yazılım Mühendisliği", "akts": 5, "onKosulOlduguDersler": [] },
    { "kod": "ORN207", "ad": "Teknik İletişim", "akts": 3, "onKosulOlduguDersler": [] }
  ],
  "planKisitlari": { "aktsSiniri": 30, "kalanAkts": 25 }
}
```

## Beklenen çıktı

| Alan | İçerik | Sınır |
| --- | --- | --- |
| `ozet` | Önerinin bir iki cümlelik özeti | 1–300 karakter |
| `oneriler[].dersKodu` | Önerilen dersin kodu | Alınabilecek dersler içinden |
| `oneriler[].gerekce` | Dersin neden önerildiği | 1–300 karakter |
| `oneriler[].dayanaklar` | Yararlanılan bilgi: `HEDEF`, `TAMAMLANAN_DERSLER`, `PLAN_KISITLARI` | En az bir |
| `uyarilar` | Belirsizlikler ve eksik bilgiler | 0–5 uyarı, her biri en fazla 200 karakter |

Bir yanıtta en fazla 6 öneri olur. Şema Zod ile şöyle yazılır:

```typescript
const Dayanak = z.enum(["HEDEF", "TAMAMLANAN_DERSLER", "PLAN_KISITLARI"]);

const OneriYaniti = z.object({
  ozet: z.string().min(1).max(300),
  oneriler: z.array(z.object({
    dersKodu: z.string().min(1).max(20),
    gerekce: z.string().min(1).max(300),
    dayanaklar: z.array(Dayanak).min(1),
  })).max(6),
  uyarilar: z.array(z.string().min(1).max(200)).max(5),
});
```

Örnek çıktı:

```json
{
  "ozet": "Makine Öğrenmesi dersine giden iki eksik ön koşula öncelik verildi.",
  "oneriler": [
    {
      "dersKodu": "ORN205",
      "gerekce": "Yapay zekâ hedefiniz için temel olan Makine Öğrenmesi dersinin ön koşuludur.",
      "dayanaklar": ["HEDEF"]
    },
    {
      "dersKodu": "ORN103",
      "gerekce": "Algoritma Analizi dersini açar.",
      "dayanaklar": ["HEDEF", "TAMAMLANAN_DERSLER"]
    }
  ],
  "uyarilar": ["Ders saatleri bilinmediği için çakışma denetlenmedi."]
}
```

Gemini, yanıtı verilen JSON şemasına uydurabilir, fakat içeriğin doğru olduğunu garanti etmez; Google sonucu uygulamada ayrıca denetlemeyi önerir ([yapılandırılmış çıktı belgesi](https://aistudio.google.com/docs/structured-output?generate-content=true&hl=en)). Bu yüzden 4. ve 5. adımlar atlanamaz. Modele gönderilen şemada `dersKodu`, alınabilecek derslerin kodlarıyla sınırlanır; bu yalnızca hatayı azaltır, denetimin yerini tutmaz.

## API

`POST /api/planlar/{id}/oneriler` yeni öneri ister, aynı adrese `GET` geçmişi okur. Kod `src/lib/ai/` klasöründedir.

| Durum | HTTP | Yanıt |
| --- | --- | --- |
| Öneri üretildi | 201 | `{ "oneri": { … }, "mesaj": null }`; `oneri` geçmişteki kayıtla aynı biçimdedir |
| Öneri listesi boş | 201 | `oneri.dersler` boş, `mesaj` dolu |
| Alınabilecek ders kalmadı | 200 | `{ "oneri": null, "mesaj": "…" }` |
| Servis hatası | 429, 502, 503 | `{ "hata": "…", "detay": { "tur": "…" } }` |

`tur` değerleri `ULASILAMIYOR`, `SINIR_DOLDU`, `KAPALI` ve `GECERSIZ_YANIT`’tır. Ekran `mesaj` veya `hata` metnini olduğu gibi gösterebilir.

Önerilerin kural denetimi (5. adım) P3-16’da eklenecektir. O zamana kadar yeni önerilerin `ihlaller` listesi boştur ve “kurallara uygun” anlamına gelmez. Kurala aykırı ders yine de plana eklenemez; karar API’si kuralları kendisi çalıştırır.

## Tavsiye etiketi

Her önerinin üstünde ve öneri geçmişinde şu metin görünür:

> **Yapay zekâ tavsiyesi.** Resmî akademik danışmanlık kararının yerine geçmez. Son kararı siz verirsiniz.

- Etiket kapatılamaz ve gerekçeyle aynı kartta durur.
- Metin uygulamada sabittir, AI tarafından üretilmez.
- Kural denetiminden geçmeyen öneride ayrıca “Kurallara uymuyor” yazar, nedeni gösterilir ve “Plana ekle” düğmesi kapalıdır.

## Öğrenci kararı

| Karar | Anlamı | Plana etkisi |
| --- | --- | --- |
| Bekliyor | Henüz karar verilmedi | Yok |
| Kabul edildi | Önerilen ders olduğu gibi alındı | Ders eklenir |
| Düzenlendi | Öğrenci önerilen ders yerine başka bir ders seçti | Seçilen ders eklenir |
| Reddedildi | Ders istenmedi | Yok |

Karar her ders için ayrı ve bir kez verilir. Öğrenci sonradan vazgeçerse planı elle değiştirir; geçmişteki karar korunur.

## Hata durumları

Hiçbir hata planı değiştirmez ve elle planlama her durumda açık kalır.

| Durum | Sistem ne yapar | Kullanıcının gördüğü |
| --- | --- | --- |
| 20 saniyede yanıt gelmez veya bağlantı kurulamaz | Çağrıyı keser | Öneri servisine şu anda ulaşılamıyor. Planınızı elle kurmaya devam edebilirsiniz. |
| Kota veya günlük çağrı sınırı doldu | Yeni çağrı yapmaz | Bugünkü öneri sınırı doldu. Planınızı elle kurabilirsiniz. |
| Anahtar eksik veya geçersiz | Sunucu kaydına yalnızca hata türünü ve HTTP kodunu yazar | Öneri servisi şu anda kapalı. |
| Yanıt şemaya uymuyor | Yanıtı atar | Geçerli bir öneri üretilemedi. Yeniden deneyebilirsiniz. |
| Öneri listesi boş | Varsa uyarıları gösterir | Bu bilgilerle uygun bir öneri bulunamadı. |
| Bir öneri kurala uymuyor | O öneriyi işaretler, diğerlerini gösterir | Kurallara uymuyor: nedeni yazılır. |
| Alınabilecek ders kalmadı | AI servisini hiç çağırmaz | Bu dönem için eklenebilecek ders bulunmuyor. |

## Mahremiyet ve güvenlik

- **Yalnızca sentetik veri gönderilir.** Ücretsiz katmanda Google, gönderilen içeriği ürünlerini geliştirmek için kullanır ve insanlar inceleyebilir; kişisel bilgi gönderilmemesini ister ([Gemini API koşulları, 7 Ekim 2025 sürümü](https://ai.google.dev/gemini-api/terms-archive/terms_10_07_25?authuser=0)).
- **Hedef alanı serbest metindir.** Yanında “Adınızı, numaranızı veya başka kişisel bilgileri yazmayın” uyarısı durur.
- **Hedefin içindeki talimatlar uygulanmaz.** Hedef, istemde veri olarak ayrılır. Model yine de yanıltılırsa kural motoru geçersiz dersi durdurur.
- **Anahtar yalnızca sunucudaki `.env` dosyasındadır.** AI isteği tarayıcıdan değil sunucudan yapılır.
- **AI araç kullanmaz.** Veri tabanına erişemez, plana kendisi ders ekleyemez.
- **Sunucu kayıtlarına** hedef, istem veya yanıt metni yazılmaz.

### Saklanan ve saklanmayan bilgiler

| Saklanır | Saklanmaz |
| --- | --- |
| Özet, uyarılar, önerilen dersler ve gerekçeleri | Gönderilen istemin tam metni |
| Dayanaklar ve kural denetiminin sonucu | Servisin ham yanıtı |
| Öğrencinin kararı ve seçtiği ders | API anahtarı |
| Model adı, istem sürümü, tarih | Şemaya uymadığı için atılan yanıt |

## Model ve maliyet sınırı

- Başlangıç modeli Gemini 3.5 Flash-Lite’tır. Model adı ortam değişkeninde durur ve her öneriyle birlikte kaydedilir.
- Hedef maliyet 0 dolardır; ücretsiz katman kullanılır. Uygulama günde en fazla 50 çağrı yapar (öneri). Gün Türkiye saatine göre değişir; başarısız çağrılar da sayılır.
- Otomatik testler gerçek servisi çağırmaz, kayıtlı örnek yanıt kullanır.

## Bilinen sınırlar

- Model aynı girdiye farklı öneriler verebilir ve ikna edici ama yanlış gerekçe yazabilir. Kural motoru dersi denetler, gerekçenin doğruluğunu denetlemez.
- Ders saatleri ve kontenjan bilinmez.
- Öneriler yalnızca seçilen dönem içindir.
