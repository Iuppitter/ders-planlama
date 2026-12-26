# Ders Planlama

Öğrencinin dönem planını kurduğu, kural motorunun planı denetlediği ve yapay zekânın gerekçeli öneri verdiği web uygulaması.

Bütün dersler, kurallar ve öğrenciler varsayımsaldır. Öneriler ve onaylar resmî akademik karar değildir.

## Kurulum

[Node.js](https://nodejs.org) 24 veya 22 (en az 22.12) ile Git gerekir. Prisma, Node.js 23'te kurulmaz. Windows'ta komutları Git Bash'te çalıştırın.

```bash
git clone https://github.com/Iuppitter/ders-planlama.git
cd ders-planlama
npm install
cp .env.example .env
npm run db:kur
npm run dev
```

`npm run db:kur`, `dev.db` adlı SQLite dosyasını oluşturur ve sentetik örnek verileri yükler. Uygulama http://localhost:3000 adresinde örnek öğrenciler ve ders kataloğuyla açılır.

## AI önerisi

Öneri almak için [Google AI Studio](https://aistudio.google.com/apikey)'dan alınan anahtar `.env` dosyasındaki `GEMINI_API_KEY` satırına yazılır ve sunucu yeniden başlatılır. Anahtar yoksa uygulama elle planlamayla çalışır. Hedef alanına gerçek kişisel bilgi yazmayın; metin Google'a gönderilir.

## Komutlar

| Komut | İşi |
| --- | --- |
| `npm run dev` | Geliştirme sunucusunu başlatır |
| `npm run db:kur` | Migration'ları uygular, veri tabanı boşsa örnek veriyi yükler |
| `npm run db:sifirla` | **Yerel veri tabanını siler** ve örnek veriyle yeniden kurar |
| `npm test` | Testleri çalıştırır |
| `npm run lint` | Kod kurallarını denetler |
| `npm run typecheck` | TypeScript tiplerini denetler |
| `npm run build` | Üretim derlemesini alır |

## Belgeler

- [Proje planı](docs/proje-plani.md)
- [Veri modeli](docs/veri-modeli.md)
- [Risk kaydı](docs/risk-kaydi.md)
