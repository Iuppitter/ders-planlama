import { planDetayliInclude } from "@/lib/api/yardimcilar";
import { onceMi, planiDenetle } from "@/lib/kurallar/motor";
import { veritabani } from "@/lib/veritabani";
import type { OneriGirdisi } from "./sozlesme";

/**
 * AI servisine gidecek girdiyi yalnızca izinli alanlardan kurar. Plan yoksa null döner.
 * Alınabilecek dersler, plana eklendiğinde kendisi kural ihlali doğurmayan derslerdir.
 */
export async function oneriGirdisiKur(planId: number): Promise<OneriGirdisi | null> {
  const [plan, katalog] = await Promise.all([
    veritabani.donemPlani.findUnique({ where: { id: planId }, include: planDetayliInclude }),
    veritabani.ders.findMany({
      orderBy: { kod: "asc" },
      include: {
        onKosullari: { include: { onKosulDers: true } },
        onKosulOlduklari: { include: { ders: true }, orderBy: { ders: { kod: "asc" } } },
      },
    }),
  ]);
  if (!plan) return null;

  const { donem, ogrenci } = plan;
  const kuralDersi = (ders: (typeof plan.dersler)[number]["ders"]) => ({
    kod: ders.kod,
    akts: ders.akts,
    onKosullar: ders.onKosullari.map((o) => o.onKosulDers.kod),
  });
  const planDersleri = plan.dersler.map(({ ders }) => kuralDersi(ders));
  const gecmis = ogrenci.kayitlar.map((k) => ({ dersKodu: k.ders.kod, durum: k.durum, donem: k.donem }));
  const gecilenler = new Set(
    gecmis.filter((k) => k.durum === "GECTI" && onceMi(k.donem, donem)).map((k) => k.dersKodu),
  );

  // Planda olan ve geçilen dersler K-03 ile elenir.
  const alinabilecekler = katalog.filter((ders) =>
    planiDenetle({ donem, dersler: [...planDersleri, kuralDersi(ders)], gecmis }).every(
      (ihlal) => !ihlal.dersKodlari.includes(ders.kod),
    ),
  );
  const planAkts = planDersleri.reduce((toplam, ders) => toplam + ders.akts, 0);

  return {
    hedef: ogrenci.hedef,
    tamamlananDersler: katalog.filter((d) => gecilenler.has(d.kod)).map(({ kod, ad }) => ({ kod, ad })),
    alinabilecekDersler: alinabilecekler.map(({ kod, ad, akts, onKosulOlduklari }) => ({
      kod,
      ad,
      akts,
      onKosulOlduguDersler: onKosulOlduklari.map((o) => o.ders.ad),
    })),
    planKisitlari: { aktsSiniri: donem.maxAkts, kalanAkts: Math.max(0, donem.maxAkts - planAkts) },
  };
}
