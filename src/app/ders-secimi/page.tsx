import { DersSecimiEkrani } from "@/components/DersSecimiEkrani";
import { veritabani } from "@/lib/veritabani";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ ogrenci?: string; donem?: string }>;
};

export default async function DersSecimiSayfasi({ searchParams }: Props) {
  const params = await searchParams;
  const hamOgrenciId = params.ogrenci ? Number(params.ogrenci) : NaN;
  const hamDonemId = params.donem ? Number(params.donem) : NaN;

  const [ogrenciler, donemler, dersler] = await Promise.all([
    veritabani.ogrenci.findMany({
      orderBy: { takmaAd: "asc" },
      select: { id: true, takmaAd: true, hedef: true, seviye: true },
    }),
    veritabani.donem.findMany({
      orderBy: [{ yil: "asc" }, { ad: "desc" }],
    }),
    veritabani.ders.findMany({
      orderBy: { kod: "asc" },
      include: {
        onKosullari: {
          include: { onKosulDers: { select: { id: true, kod: true, ad: true } } },
        },
      },
    }),
  ]);

  const baslangicOgrenciId =
    Number.isInteger(hamOgrenciId) && ogrenciler.some((o) => o.id === hamOgrenciId)
      ? hamOgrenciId
      : null;
  const baslangicDonemId =
    Number.isInteger(hamDonemId) && donemler.some((d) => d.id === hamDonemId)
      ? hamDonemId
      : null;

  return (
    <DersSecimiEkrani
      ogrenciler={ogrenciler}
      donemler={donemler}
      dersler={dersler.map((d) => ({
        id: d.id,
        kod: d.kod,
        ad: d.ad,
        akts: d.akts,
        onKosullar: d.onKosullari.map((o) => o.onKosulDers),
      }))}
      baslangicOgrenciId={baslangicOgrenciId}
      baslangicDonemId={baslangicDonemId}
    />
  );
}
