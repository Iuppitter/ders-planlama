import { veritabani } from "@/lib/veritabani";
import { OneriHatasi } from "./sozlesme";

const GUNLUK_CAGRI_SINIRI = 50;

// Geliştirmede kod değişince sayaç sıfırlanmasın diye genel nesnede durur.
const genel = globalThis as typeof globalThis & { aiCagriSayaci?: { gun: string; adet: number } };

/**
 * Türkiye saatine göre bugünün çağrı hakkından bir tane kullanır; hak kalmadıysa OneriHatasi fırlatır.
 * Başarısız çağrılar yalnızca bellekte sayılır. Uygulama yeniden başlarsa sayım, bugün kaydedilen önerilerden sürer.
 */
export async function cagriHakkiKullan() {
  const gun = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (genel.aiCagriSayaci?.gun !== gun) {
    const adet = await veritabani.aiOneri.count({ where: { tarih: { gte: new Date(`${gun}T00:00:00+03:00`) } } });
    // Beklerken başka bir istek sayacı kurmuş olabilir.
    if (genel.aiCagriSayaci?.gun !== gun) genel.aiCagriSayaci = { gun, adet };
  }
  const sayac = genel.aiCagriSayaci!;
  if (sayac.adet >= GUNLUK_CAGRI_SINIRI) throw new OneriHatasi("SINIR_DOLDU");
  sayac.adet += 1;
}
