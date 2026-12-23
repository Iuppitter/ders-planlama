# Ders Planlama

Öğrencinin dönem planını kurduğu, kural motorunun planı denetlediği ve yapay zekânın gerekçeli öneri verdiği web uygulaması.

Bütün dersler, kurallar ve öğrenciler varsayımsaldır. Öneriler ve onaylar resmî akademik karar değildir.

## Kurulum

[Node.js](https://nodejs.org) 22.12 veya üstü ile Git gerekir. Windows'ta komutları Git Bash'te çalıştırın.

```bash
git clone https://github.com/Iuppitter/ders-planlama.git
cd ders-planlama
npm install
cp .env.example .env
npm run dev
```

Uygulama http://localhost:3000 adresinde açılır.

## Komutlar

| Komut | İşi |
| --- | --- |
| `npm run dev` | Geliştirme sunucusunu başlatır |
| `npm test` | Testleri çalıştırır |
| `npm run lint` | Kod kurallarını denetler |
| `npm run typecheck` | TypeScript tiplerini denetler |
| `npm run build` | Üretim derlemesini alır |

## Belgeler

- [Proje planı](docs/proje-plani.md)
- [Risk kaydı](docs/risk-kaydi.md)
