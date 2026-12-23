import { NextResponse } from "next/server";
import {
  danismanGerekli,
  govdeOku,
  hataYaniti,
  pozitifTamSayiMi,
  prismaHatasiniCevir,
} from "@/lib/api/yardimcilar";
import { veritabani } from "@/lib/veritabani";

const dersInclude = {
  onKosullari: {
    include: { onKosulDers: { select: { id: true, kod: true, ad: true, akts: true } } },
  },
} as const;

export async function GET() {
  const dersler = await veritabani.ders.findMany({
    orderBy: { kod: "asc" },
    include: dersInclude,
  });

  return NextResponse.json(
    dersler.map((d) => ({
      id: d.id,
      kod: d.kod,
      ad: d.ad,
      akts: d.akts,
      onKosullar: d.onKosullari.map((o) => o.onKosulDers),
    })),
  );
}

export async function POST(istek: Request) {
  const yetkiHatasi = danismanGerekli(istek);
  if (yetkiHatasi) return yetkiHatasi;

  const okunan = await govdeOku(istek);
  if (!okunan.ok) return okunan.yanit;

  const { kod, ad, akts, onKosulIds } = okunan.veri;

  if (typeof kod !== "string" || kod.trim().length === 0) {
    return hataYaniti("Ders kodu boş bırakılamaz.", 400);
  }
  if (typeof ad !== "string" || ad.trim().length === 0) {
    return hataYaniti("Ders adı boş bırakılamaz.", 400);
  }
  if (!pozitifTamSayiMi(akts)) {
    return hataYaniti("AKTS sıfırdan büyük bir tam sayı olmalıdır.", 400);
  }

  let benzersizOnKosulIds: number[] = [];
  if (onKosulIds !== undefined) {
    if (!Array.isArray(onKosulIds) || !onKosulIds.every(pozitifTamSayiMi)) {
      return hataYaniti("Ön koşul kimlikleri pozitif tam sayı listesi olmalıdır.", 400);
    }
    benzersizOnKosulIds = [...new Set(onKosulIds)];
  }

  try {
    const olusturulan = await veritabani.ders.create({
      data: {
        kod: kod.trim(),
        ad: ad.trim(),
        akts,
        onKosullari:
          benzersizOnKosulIds.length > 0
            ? { create: benzersizOnKosulIds.map((onKosulDersId) => ({ onKosulDersId })) }
            : undefined,
      },
      include: dersInclude,
    });

    return NextResponse.json(
      {
        id: olusturulan.id,
        kod: olusturulan.kod,
        ad: olusturulan.ad,
        akts: olusturulan.akts,
        onKosullar: olusturulan.onKosullari.map((o) => o.onKosulDers),
      },
      { status: 201 },
    );
  } catch (hata) {
    return prismaHatasiniCevir(hata);
  }
}

