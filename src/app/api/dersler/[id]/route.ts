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

const dersInclude = {
  onKosullari: {
    include: { onKosulDers: { select: { id: true, kod: true, ad: true, akts: true } } },
  },
} as const;

export async function GET(_istek: Request, baglam: Baglam) {
  const { id: hamId } = await baglam.params;
  const id = idCoz(hamId);
  if (!id) return hataYaniti("Geçersiz ders kimliği.", 400);

  const ders = await veritabani.ders.findUnique({ where: { id }, include: dersInclude });
  if (!ders) return hataYaniti("Ders bulunamadı.", 404);

  return NextResponse.json({
    id: ders.id,
    kod: ders.kod,
    ad: ders.ad,
    akts: ders.akts,
    onKosullar: ders.onKosullari.map((o) => o.onKosulDers),
  });
}

export async function PATCH(istek: Request, baglam: Baglam) {
  const yetkiHatasi = danismanGerekli(istek);
  if (yetkiHatasi) return yetkiHatasi;

  const { id: hamId } = await baglam.params;
  const id = idCoz(hamId);
  if (!id) return hataYaniti("Geçersiz ders kimliği.", 400);

  const okunan = await govdeOku(istek);
  if (!okunan.ok) return okunan.yanit;

  const { kod, ad, akts, onKosulIds } = okunan.veri;
  const guncelleme: { kod?: string; ad?: string; akts?: number } = {};

  if (kod !== undefined) {
    if (typeof kod !== "string" || kod.trim().length === 0) {
      return hataYaniti("Ders kodu boş bırakılamaz.", 400);
    }
    guncelleme.kod = kod.trim();
  }
  if (ad !== undefined) {
    if (typeof ad !== "string" || ad.trim().length === 0) {
      return hataYaniti("Ders adı boş bırakılamaz.", 400);
    }
    guncelleme.ad = ad.trim();
  }
  if (akts !== undefined) {
    if (!pozitifTamSayiMi(akts)) {
      return hataYaniti("AKTS sıfırdan büyük bir tam sayı olmalıdır.", 400);
    }
    guncelleme.akts = akts;
  }

  let benzersizOnKosulIds: number[] | undefined;
  if (onKosulIds !== undefined) {
    if (!Array.isArray(onKosulIds) || !onKosulIds.every(pozitifTamSayiMi)) {
      return hataYaniti("Ön koşul kimlikleri pozitif tam sayı listesi olmalıdır.", 400);
    }
    benzersizOnKosulIds = [...new Set(onKosulIds)];
    if (benzersizOnKosulIds.includes(id)) {
      return hataYaniti("Bir ders kendisinin ön koşulu olamaz.", 400);
    }
  }

  if (Object.keys(guncelleme).length === 0 && benzersizOnKosulIds === undefined) {
    return hataYaniti("Güncellenecek en az bir alan gönderilmelidir.", 400);
  }

  try {
    const guncellenen = await veritabani.$transaction(async (vt) => {
      if (benzersizOnKosulIds !== undefined) {
        await vt.onKosul.deleteMany({ where: { dersId: id } });
      }
      return vt.ders.update({
        where: { id },
        data: {
          ...guncelleme,
          onKosullari:
            benzersizOnKosulIds !== undefined
              ? { create: benzersizOnKosulIds.map((onKosulDersId) => ({ onKosulDersId })) }
              : undefined,
        },
        include: dersInclude,
      });
    });

    return NextResponse.json({
      id: guncellenen.id,
      kod: guncellenen.kod,
      ad: guncellenen.ad,
      akts: guncellenen.akts,
      onKosullar: guncellenen.onKosullari.map((o) => o.onKosulDers),
    });
  } catch (hata) {
    return prismaHatasiniCevir(hata);
  }
}

export async function DELETE(istek: Request, baglam: Baglam) {
  const yetkiHatasi = danismanGerekli(istek);
  if (yetkiHatasi) return yetkiHatasi;

  const { id: hamId } = await baglam.params;
  const id = idCoz(hamId);
  if (!id) return hataYaniti("Geçersiz ders kimliği.", 400);

  try {
    await veritabani.ders.delete({ where: { id } });
    return NextResponse.json({ silindi: true, id });
  } catch (hata) {
    return prismaHatasiniCevir(hata);
  }
}

