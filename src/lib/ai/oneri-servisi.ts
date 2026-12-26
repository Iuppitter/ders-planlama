import { veritabani } from "@/lib/veritabani";
import { cagriHakkiKullan } from "./cagri-siniri";
import { geminiAyari, geminidenOneriAl } from "./gemini";
import { oneriGirdisiKur } from "./girdi";
import { ISTEM_SURUMU } from "./istem";
import type { OneriYaniti } from "./sozlesme";

export type OneriSonucu = { durum: "PLAN_YOK" } | { durum: "DERS_YOK" } | { durum: "KAYDEDILDI"; oneriId: number };

/** Plan için AI önerisi alır ve kaydeder; planı değiştirmez. Servis hatasında OneriHatasi fırlatır. */
export async function oneriUret(planId: number): Promise<OneriSonucu> {
  const girdi = await oneriGirdisiKur(planId);
  if (!girdi) return { durum: "PLAN_YOK" };
  if (girdi.alinabilecekDersler.length === 0) return { durum: "DERS_YOK" };

  const ayar = geminiAyari();
  await cagriHakkiKullan();
  const yanit = await geminidenOneriAl(ayar, girdi);
  return { durum: "KAYDEDILDI", oneriId: await oneriyiKaydet(planId, ayar.model, yanit) };
}

function oneriyiKaydet(planId: number, model: string, { ozet, oneriler, uyarilar }: OneriYaniti): Promise<number> {
  const tekil = oneriler.filter((o, sira) => oneriler.findIndex((x) => x.dersKodu === o.dersKodu) === sira);

  return veritabani.$transaction(async (vt) => {
    const { id: oneriId } = await vt.aiOneri.create({
      data: { planId, ozet, model, istemSurumu: ISTEM_SURUMU, uyarilar: { create: uyarilar.map((metin) => ({ metin })) } },
    });
    // Prisma iç içe kayıtlarda sırayı korumaz; modelin sıralaması kaybolmasın diye tek tek eklenir.
    for (const { dersKodu, gerekce, dayanaklar } of tekil) {
      const ders = await vt.ders.findUnique({ where: { kod: dersKodu }, select: { id: true } });
      // P3-16: Öneri burada K-01–K-04 ile denetlenecek, sonuç `ihlaller` ilişkisine yazılacak.
      await vt.aiOneriDersi.create({
        data: {
          oneriId,
          onerilenKod: dersKodu,
          dersId: ders?.id ?? null,
          gerekce,
          hedefDayanagi: dayanaklar.includes("HEDEF"),
          tamamlananDerslerDayanagi: dayanaklar.includes("TAMAMLANAN_DERSLER"),
          planKisitlariDayanagi: dayanaklar.includes("PLAN_KISITLARI"),
        },
      });
    }
    return oneriId;
  });
}
