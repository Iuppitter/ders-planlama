import { NextResponse } from "next/server";
import { govdeOku, hataYaniti, prismaHatasiniCevir } from "@/lib/api/yardimcilar";
import { veritabani } from "@/lib/veritabani";

export async function GET() {
  const ogrenciler = await veritabani.ogrenci.findMany({
    orderBy: { takmaAd: "asc" },
    include: {
      _count: { select: { kayitlar: true, planlar: true } },
    },
  });
  return NextResponse.json(ogrenciler);
}

export async function POST(istek: Request) {
  const okunan = await govdeOku(istek);
  if (!okunan.ok) return okunan.yanit;

  const { takmaAd, hedef, seviye } = okunan.veri;

  if (typeof takmaAd !== "string" || takmaAd.trim().length === 0) {
    return hataYaniti("Takma ad boş bırakılamaz.", 400);
  }
  if (typeof hedef !== "string" || hedef.trim().length === 0 || hedef.trim().length > 300) {
    return hataYaniti("Hedef 1 ile 300 karakter arasında olmalıdır.", 400);
  }
  if (typeof seviye !== "number" || !Number.isInteger(seviye) || seviye < 1 || seviye > 8) {
    return hataYaniti("Seviye 1 ile 8 arasında bir tam sayı olmalıdır.", 400);
  }

  try {
    const olusturulan = await veritabani.ogrenci.create({
      data: {
        takmaAd: takmaAd.trim(),
        hedef: hedef.trim(),
        seviye,
      },
    });
    return NextResponse.json(olusturulan, { status: 201 });
  } catch (hata) {
    return prismaHatasiniCevir(hata);
  }
}

