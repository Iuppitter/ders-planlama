# Ders Planlama

Öğrencinin dönem planını kurduğu, kural motorunun planı denetlediği ve yapay zekânın gerekçeli öneri verdiği web uygulaması.

**Canlı önizleme:** [ders-planlama.onrender.com](https://ders-planlama.onrender.com) (parola gerekmez; ilk açılış bir dakikayı aşabilir, örnek veri zaman zaman başa döner)

Bütün dersler, kurallar ve öğrenciler varsayımsaldır. Öneriler ve onaylar resmî akademik karar değildir.

## Gereksinimler

- [Node.js](https://nodejs.org) **24** veya **22** (en az `22.12`) — Prisma, Node.js 23'te kurulmaz.
- [Git](https://git-scm.com)

## Kurulum ve çalıştırma

Windows'ta komutları **Git Bash**'te çalıştırmanız önerilir.

```bash
git clone https://github.com/Iuppitter/ders-planlama.git
cd ders-planlama
npm install
cp .env.example .env
npm run db:kur
npm run dev
```

> **Windows PowerShell kullanıyorsanız:** `cp .env.example .env` yerine `Copy-Item .env.example .env` yazın. Betik yürütme ilkesi `npm.ps1` dosyasını engellerse komutları `npm.cmd` ile çalıştırın (ör. `npm.cmd run dev`).

`npm run db:kur`, `dev.db` adlı SQLite dosyasını oluşturur, migration'ları uygular ve veri tabanı boşsa sentetik örnek verileri yükler. Sunucu açıldıktan sonra tarayıcıda **http://localhost:3000** adresini açın.

### İlk açılışta ne görürsünüz?

Uygulama örnek veriyle hazır açılır; parola girmeniz gerekmez:

- **Örnek kullanıcılar:** `ornek-ogrenci-1` (varsayılan seçili; planı boş olduğu için yeni plan kurmayı deneyebilirsiniz), `ornek-ogrenci-2` (3 tamamlanan ders, 2 planlanan ders, kayıtlı örnek AI önerileri ve danışman yorumu hazır) ve `ornek-danisman-1`.
- **Örnek katalog:** `ORN101`–`ORN301` arasında 12 sentetik ders ve 3 dönem (`2025 Güz`, `2025 Bahar`, `2026 Güz`; dönem sınırı `30 AKTS`).
- **Ekranlar:**
  - `/` — **Öğrenci Panosu** (profil, hedef, tamamlanan ve planlanan dersler, son danışman yorumu)
  - `/ders-secimi` — **Ders Seçimi ve Dönem Planı** (katalog arama/filtre, canlı AKTS ve `K-01`/`K-02`/`K-03` kural denetimi)
  - `/oneriler` — **AI Ders Önerileri** (gerekçeli tavsiyeler, kabul/düzenle/ret ve öneri geçmişi; hazır örnek öneriyi görmek için öğrenci seçicisinden `ornek-ogrenci-2` seçin — planı olmayan `ornek-ogrenci-1` için `"Yeni öneri al"` düğmesi önce plan kaydedilene kadar kapalıdır)
  - `/danisman` — **Danışman Değerlendirme Paneli** (plan kuyruğu, salt okunur AI geçmişi, onay / yorumlu düzeltme isteme)

## AI önerisi (isteğe bağlı)

Canlı AI önerisi almak için [Google AI Studio](https://aistudio.google.com/apikey)'dan alınan anahtar `.env` dosyasındaki `GEMINI_API_KEY` satırına yazılır ve sunucu yeniden başlatılır.

- **Anahtar olmadan da çalışır:** `GEMINI_API_KEY` boş bırakıldığında uygulama elle planlamayla tamamen çalışır; `ornek-ogrenci-2` için kayıtlı örnek öneri de ekranda görülebilir. `"Yeni öneri al"` düğmesine basılırsa anlaşılır bir bilgi mesajı döner ve plan bozulmaz.
- **Gizlilik:** Hedef alanına gerçek ad, öğrenci numarası veya kişisel bilgi yazmayın; öneri istendiğinde bu metin Google'a gönderilir.

## Komutlar

| Komut | İşi |
| --- | --- |
| `npm run dev` | Geliştirme sunucusunu başlatır (`http://localhost:3000`) |
| `npm run db:kur` | Migration'ları uygular, veri tabanı boşsa örnek veriyi yükler |
| `npm run db:sifirla` | **Yerel veri tabanını siler** ve örnek veriyle yeniden kurar |
| `npm test` | Otomatik testleri çalıştırır (gerçek AI çağırmaz) |
| `npm run lint` | Kod kurallarını denetler |
| `npm run typecheck` | TypeScript tiplerini denetler |
| `npm run build` | Üretim derlemesini alır |

## Kısa sorun giderme

| Sorun | Çözüm |
| --- | --- |
| `db:kur` sırasında ortam değişkeni hatası | `.env` dosyasını oluşturduğunuzu (`cp .env.example .env`) kontrol edin. |
| Örnek veriler bozuldu / sıfırlamak istiyorum | `npm run db:sifirla` çalıştırın (yalnızca yerel `dev.db` silinir ve yeniden kurulur). |
| `3000` portu kullanımda | Açık kalan eski geliştirme sunucusunu kapatın veya `npm run dev -- -p 3001` kullanın. |
| `Öneri servisi şu anda kapalı.` mesajı | `.env` içindeki `GEMINI_API_KEY` boştur veya geçersizdir; elle planlama çalışmaya devam eder. |

## Belgeler

- [Proje planı](docs/proje-plani.md)
- [Paydaşlar ve kullanım senaryoları](docs/analiz/01-senaryolar.md)
- [Gereksinimler ve kabul kriterleri](docs/analiz/02-gereksinimler.md)
- [Örnek akademik kurallar](docs/analiz/03-ornek-kurallar.md)
- [AI girdi, çıktı ve mahremiyet tasarımı](docs/analiz/04-ai-tasarimi.md)
- [Gereksinim ve test eşleştirmesi](docs/analiz/05-test-eslestirmesi.md)
- [Veri modeli](docs/veri-modeli.md)
- [Ekran taslakları (wireframe)](docs/ekran-taslaklari/)
- [Kullanıcı kılavuzu ve AI şeffaflık notu](docs/kullanici-kilavuzu.md)
- [Sonuç raporu ve sunum planı](docs/sonuc-raporu-ve-sunum.md)
- [AI değerlendirme vakaları](docs/test/ai-degerlendirme-vakalari.md)
- [Risk kaydı](docs/risk-kaydi.md)
