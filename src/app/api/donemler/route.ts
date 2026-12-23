import { NextResponse } from "next/server";
import {
  danismanGerekli,
  govdeOku,
  hataYaniti,
  pozitifTamSayiMi,
  prismaHatasiniCevir,
} from "@/lib/api/yardimcilar";
import { veritabani } from "@/lib/veritabani";

const gecerliDonemAdlari = new Set(["GUZ", "BAHAR"]);

export async function GET() {
  const donemler = await veritabani.donem.findMany({
    orderBy: [{ yil: "asc" }, { ad: "desc" }],
  });
  return NextResponse.json(donemler);
}

export async function POST(istek: Request) {
  const yetkiHatasi = danismanGerekli(istek);
  if (yetkiHatasi) return yetkiHatasi;

  const okunan = await govdeOku(istek);
  if (!okunan.ok) return okunan.yanit;

  const { yil, ad, maxAkts } = okunan.veri;

  if (typeof yil !== "number" || !Number.isInteger(yil) || yil < 2000 || yil > 2100) {
    return hataYaniti("Yıl 2000 ile 2100 arasında bir tam sayı olmalıdır.", 400);
  }
  if (typeof ad !== "string" || !gecerliDonemAdlari.has(ad)) {
    return hataYaniti("Dönem adı GUZ veya BAHAR olmalıdır.", 400);
  }
  if (!pozitifTamSayiMi(maxAkts)) {
    return hataYaniti("En fazla AKTS sıfırdan büyük bir tam sayı olmalıdır.", 400);
  }

  try {
    const olusturulan = await veritabani.donem.create({
      data: {
        yil,
        ad: ad as "GUZ" | "BAHAR",
        maxAkts,
      },
    });
    return NextResponse.json(olusturulan, { status: 201 });
  } catch (hata) {
    return prismaHatasiniCevir(hata);
  }
}

