import { OgrenciPanosu } from "@/components/OgrenciPanosu";
import { veritabani } from "@/lib/veritabani";

// Sayfa derleme sırasında değil, her istekte veri tabanından okunur.
export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ ogrenci?: string }>;
};

export default async function AnaSayfa({ searchParams }: Props) {
  const params = await searchParams;
  const hamOgrenciId = params.ogrenci ? Number(params.ogrenci) : NaN;

  const [ogrenciler, donemler] = await Promise.all([
    veritabani.ogrenci.findMany({
      orderBy: { takmaAd: "asc" },
      select: { id: true, takmaAd: true, hedef: true, seviye: true },
    }),
    veritabani.donem.findMany({
      orderBy: [{ yil: "asc" }, { ad: "desc" }],
    }),
  ]);

  const baslangicOgrenciId =
    Number.isInteger(hamOgrenciId) && ogrenciler.some((o) => o.id === hamOgrenciId)
      ? hamOgrenciId
      : null;
  const aktifDonem = donemler.at(-1) ?? null;

  return (
    <OgrenciPanosu
      baslangicOgrencileri={ogrenciler}
      aktifDonem={aktifDonem}
      baslangicOgrenciId={baslangicOgrenciId}
    />
  );
}
