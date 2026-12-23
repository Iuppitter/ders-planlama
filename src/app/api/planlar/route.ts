import { NextResponse } from "next/server";
import {
  govdeOku,
  hataYaniti,
  idCoz,
  planDetayliInclude,
  planiBicimlendir,
  pozitifTamSayiMi,
  prismaHatasiniCevir,
} from "@/lib/api/yardimcilar";
import { veritabani } from "@/lib/veritabani";

export async function GET(istek: Request) {
  const { searchParams } = new URL(istek.url);
  const ogrenciIdParam = searchParams.get("ogrenciId");
  const donemIdParam = searchParams.get("donemId");

  const kosul: { ogrenciId?: number; donemId?: number } = {};

  if (ogrenciIdParam !== null) {
    const ogrenciId = idCoz(ogrenciIdParam);
    if (!ogrenciId) return hataYaniti("Geçersiz ogrenciId parametresi.", 400);
    kosul.ogrenciId = ogrenciId;
  }
  if (donemIdParam !== null) {
    const donemId = idCoz(donemIdParam);
    if (!donemId) return hataYaniti("Geçersiz donemId parametresi.", 400);
    kosul.donemId = donemId;
  }

  const planlar = await veritabani.donemPlani.findMany({
    where: kosul,
    include: planDetayliInclude,
    orderBy: [{ donem: { yil: "asc" } }, { id: "asc" }],
  });

  return NextResponse.json(planlar.map(planiBicimlendir));
}

export async function POST(istek: Request) {
  const okunan = await govdeOku(istek);
  if (!okunan.ok) return okunan.yanit;

  const { ogrenciId, donemId, dersIds } = okunan.veri;

  if (!pozitifTamSayiMi(ogrenciId)) {
    return hataYaniti("Geçerli bir ogrenciId gönderilmelidir.", 400);
  }
  if (!pozitifTamSayiMi(donemId)) {
    return hataYaniti("Geçerli bir donemId gönderilmelidir.", 400);
  }

  let temizDersIds: number[] = [];
  if (dersIds !== undefined) {
    if (!Array.isArray(dersIds) || !dersIds.every(pozitifTamSayiMi)) {
      return hataYaniti("dersIds pozitif tam sayılardan oluşan bir liste olmalıdır.", 400);
    }
    if (new Set(dersIds).size !== dersIds.length) {
      return hataYaniti("Aynı ders plana birden çok kez eklenemez.", 400);
    }
    temizDersIds = dersIds;
  }

  try {
    const olusturulan = await veritabani.donemPlani.create({
      data: {
        ogrenciId,
        donemId,
        dersler: temizDersIds.length > 0 ? { create: temizDersIds.map((dersId) => ({ dersId })) } : undefined,
      },
      include: planDetayliInclude,
    });
    return NextResponse.json(planiBicimlendir(olusturulan), { status: 201 });
  } catch (hata) {
    return prismaHatasiniCevir(hata);
  }
}

