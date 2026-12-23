import { NextResponse } from "next/server";
import { govdeOku, hataYaniti, idCoz, prismaHatasiniCevir } from "@/lib/api/yardimcilar";
import { veritabani } from "@/lib/veritabani";

type Baglam = { params: Promise<{ id: string }> };

export async function GET(_istek: Request, baglam: Baglam) {
  const { id: hamId } = await baglam.params;
  const id = idCoz(hamId);
  if (!id) return hataYaniti("Geçersiz öğrenci kimliği.", 400);

  const ogrenci = await veritabani.ogrenci.findUnique({
    where: { id },
    include: {
      kayitlar: {
        include: { ders: true, donem: true },
        orderBy: [{ donem: { yil: "asc" } }, { ders: { kod: "asc" } }],
      },
      planlar: {
        include: {
          donem: true,
          dersler: { include: { ders: true } },
        },
        orderBy: [{ donem: { yil: "asc" } }],
      },
    },
  });

  if (!ogrenci) return hataYaniti("Öğrenci bulunamadı.", 404);
  return NextResponse.json(ogrenci);
}

export async function PATCH(istek: Request, baglam: Baglam) {
  const { id: hamId } = await baglam.params;
  const id = idCoz(hamId);
  if (!id) return hataYaniti("Geçersiz öğrenci kimliği.", 400);

  const okunan = await govdeOku(istek);
  if (!okunan.ok) return okunan.yanit;

  const { takmaAd, hedef, seviye } = okunan.veri;
  const guncelleme: { takmaAd?: string; hedef?: string; seviye?: number } = {};

  if (takmaAd !== undefined) {
    if (typeof takmaAd !== "string" || takmaAd.trim().length === 0) {
      return hataYaniti("Takma ad boş bırakılamaz.", 400);
    }
    guncelleme.takmaAd = takmaAd.trim();
  }
  if (hedef !== undefined) {
    if (typeof hedef !== "string" || hedef.trim().length === 0 || hedef.trim().length > 300) {
      return hataYaniti("Hedef 1 ile 300 karakter arasında olmalıdır.", 400);
    }
    guncelleme.hedef = hedef.trim();
  }
  if (seviye !== undefined) {
    if (typeof seviye !== "number" || !Number.isInteger(seviye) || seviye < 1 || seviye > 8) {
      return hataYaniti("Seviye 1 ile 8 arasında bir tam sayı olmalıdır.", 400);
    }
    guncelleme.seviye = seviye;
  }

  if (Object.keys(guncelleme).length === 0) {
    return hataYaniti("Güncellenecek en az bir alan gönderilmelidir.", 400);
  }

  try {
    const guncellenen = await veritabani.ogrenci.update({
      where: { id },
      data: guncelleme,
    });
    return NextResponse.json(guncellenen);
  } catch (hata) {
    return prismaHatasiniCevir(hata);
  }
}

export async function DELETE(_istek: Request, baglam: Baglam) {
  const { id: hamId } = await baglam.params;
  const id = idCoz(hamId);
  if (!id) return hataYaniti("Geçersiz öğrenci kimliği.", 400);

  try {
    await veritabani.ogrenci.delete({ where: { id } });
    return NextResponse.json({ silindi: true, id });
  } catch (hata) {
    return prismaHatasiniCevir(hata);
  }
}

