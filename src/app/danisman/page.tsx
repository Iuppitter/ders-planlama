import { DanismanEkrani, type DanismanPlani } from "@/components/DanismanEkrani";
import { planDetayliInclude, planiBicimlendir } from "@/lib/api/yardimcilar";
import { veritabani } from "@/lib/veritabani";

export const dynamic = "force-dynamic";

export default async function DanismanSayfasi() {
  const [danismanlar, planlar] = await Promise.all([
    veritabani.danisman.findMany({
      orderBy: { takmaAd: "asc" },
      select: { id: true, takmaAd: true },
    }),
    veritabani.donemPlani.findMany({
      include: planDetayliInclude,
      orderBy: [{ guncellenme: "desc" }, { id: "desc" }],
    }),
  ]);

  const bicimliPlanlar: DanismanPlani[] = planlar.map((plan) => {
    const b = planiBicimlendir(plan);
    return {
      ...b,
      olusturulma: b.olusturulma.toISOString(),
      guncellenme: b.guncellenme.toISOString(),
      degerlendirmeler: b.degerlendirmeler.map((d) => ({
        ...d,
        tarih: d.tarih.toISOString(),
      })),
    };
  });

  return <DanismanEkrani danismanlar={danismanlar} baslangicPlanlari={bicimliPlanlar} />;
}
