import { NextResponse } from "next/server";
import {
  danismanGerekli,
  govdeOku,
  hataYaniti,
  idCoz,
  pozitifTamSayiMi,
  prismaHatasiniCevir,
} from "@/lib/api/yardimcilar";
import { veritabani } from "@/lib/veritabani";

type Baglam = { params: Promise<{ id: string }> };

const gecerliDonemAdlari = new Set(["GUZ", "BAHAR"]);

export async function GET(_istek: Request, baglam: Baglam) {
  const { id: hamId } = await baglam.params;
  const id = idCoz(hamId);
  if (!id) return hataYaniti("Geçersiz dönem kimliği.", 400);

  const donem = await veritabani.donem.findUnique({ where: { id } });
  if (!donem) return hataYaniti("Dönem bulunamadı.", 404);
  return NextResponse.json(donem);
}

export async function PATCH(istek: Request, baglam: Baglam) {
  const yetkiHatasi = danismanGerekli(istek);
  if (yetkiHatasi) return yetkiHatasi;

  const { id: hamId } = await baglam.params;
  const id = idCoz(hamId);
  if (!id) return hataYaniti("Geçersiz dönem kimliği.", 400);

  const okunan = await govdeOku(istek);
  if (!okunan.ok) return okunan.yanit;

  const { yil, ad, maxAkts } = okunan.veri;
  const guncelleme: { yil?: number; ad?: "GUZ" | "BAHAR"; maxAkts?: number } = {};

  if (yil !== undefined) {
    if (typeof yil !== "number" || !Number.isInteger(yil) || yil < 2000 || yil > 2100) {
      return hataYaniti("Yıl 2000 ile 2100 arasında bir tam sayı olmalıdır.", 400);
    }
    guncelleme.yil = yil;
  }
  if (ad !== undefined) {
    if (typeof ad !== "string" || !gecerliDonemAdlari.has(ad)) {
      return hataYaniti("Dönem adı GUZ veya BAHAR olmalıdır.", 400);
    }
    guncelleme.ad = ad as "GUZ" | "BAHAR";
  }
  if (maxAkts !== undefined) {
    if (!pozitifTamSayiMi(maxAkts)) {
      return hataYaniti("En fazla AKTS sıfırdan büyük bir tam sayı olmalıdır.", 400);
    }
    guncelleme.maxAkts = maxAkts;
  }

  if (Object.keys(guncelleme).length === 0) {
    return hataYaniti("Güncellenecek en az bir alan gönderilmelidir.", 400);
  }

  try {
    const guncellenen = await veritabani.donem.update({
      where: { id },
      data: guncelleme,
    });
    return NextResponse.json(guncellenen);
  } catch (hata) {
    return prismaHatasiniCevir(hata);
  }
}

export async function DELETE(istek: Request, baglam: Baglam) {
  const yetkiHatasi = danismanGerekli(istek);
  if (yetkiHatasi) return yetkiHatasi;

  const { id: hamId } = await baglam.params;
  const id = idCoz(hamId);
  if (!id) return hataYaniti("Geçersiz dönem kimliği.", 400);

  try {
    await veritabani.donem.delete({ where: { id } });
    return NextResponse.json({ silindi: true, id });
  } catch (hata) {
    return prismaHatasiniCevir(hata);
  }
}

