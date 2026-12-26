import { NextResponse } from "next/server";
import {
  govdeOku,
  hataYaniti,
  idCoz,
  planiGetir,
  pozitifTamSayiMi,
  prismaHatasiniCevir,
  rolOku,
} from "@/lib/api/yardimcilar";
import { veritabani } from "@/lib/veritabani";

type Baglam = { params: Promise<{ id: string }> };

export async function GET(_istek: Request, baglam: Baglam) {
  const { id: hamId } = await baglam.params;
  const id = idCoz(hamId);
  if (!id) return hataYaniti("Geçersiz plan kimliği.", 400);

  const plan = await planiGetir(id);
  if (!plan) return hataYaniti("Plan bulunamadı.", 404);
  return NextResponse.json(plan);
}

export async function PATCH(istek: Request, baglam: Baglam) {
  const { id: hamId } = await baglam.params;
  const id = idCoz(hamId);
  if (!id) return hataYaniti("Geçersiz plan kimliği.", 400);

  const okunan = await govdeOku(istek);
  if (!okunan.ok) return okunan.yanit;

  const { dersIds, durum } = okunan.veri;

  if (dersIds === undefined && durum === undefined) {
    return hataYaniti("Güncellenecek en az bir alan (dersIds veya durum) gönderilmelidir.", 400);
  }

  if (durum === "ONAYLANDI" || durum === "DUZELTME_ISTENDI") {
    if (rolOku(istek) !== "danisman") {
      return hataYaniti("Plan değerlendirmesi için danışman yetkisi gerekir.", 403);
    }
    return hataYaniti("Onay ve düzeltme isteği danışman değerlendirmesi uç noktasından yapılır.", 400);
  }

  // Dersleri yalnızca öğrenci değiştirir ve planı yalnızca öğrenci incelemeye gönderir (V-04).
  if (rolOku(istek) === "danisman") {
    return hataYaniti("Planı yalnızca öğrenci değiştirebilir.", 403);
  }

  if (durum !== undefined && durum !== "INCELEMEDE") {
    return hataYaniti("Geçersiz plan durumu geçişi.", 400);
  }

  let temizDersIds: number[] | undefined;
  if (dersIds !== undefined) {
    if (!Array.isArray(dersIds) || !dersIds.every(pozitifTamSayiMi)) {
      return hataYaniti("dersIds pozitif tam sayılardan oluşan bir liste olmalıdır.", 400);
    }
    if (new Set(dersIds).size !== dersIds.length) {
      return hataYaniti("Aynı ders plana birden çok kez eklenemez.", 400);
    }
    temizDersIds = dersIds;
  }

  const mevcut = await veritabani.donemPlani.findUnique({
    where: { id },
    include: { dersler: true },
  });
  if (!mevcut) return hataYaniti("Plan bulunamadı.", 404);

  const sonDersSayisi = temizDersIds !== undefined ? temizDersIds.length : mevcut.dersler.length;
  let yeniDurum = mevcut.durum;

  if (temizDersIds !== undefined && mevcut.durum === "ONAYLANDI") {
    // AC-17: Onaylı planda ders değişince durum yeniden İncelemede olur.
    yeniDurum = "INCELEMEDE";
  }

  if (durum === "INCELEMEDE") {
    if (mevcut.durum === "ONAYLANDI" && temizDersIds === undefined) {
      return hataYaniti("Onaylı plan dersleri değişmeden incelemeye gönderilemez.", 400);
    }
    if (sonDersSayisi === 0) {
      return hataYaniti("İncelemeye göndermek için planda en az bir ders olmalıdır.", 400);
    }
    yeniDurum = "INCELEMEDE";
  }

  try {
    await veritabani.$transaction(async (vt) => {
      if (temizDersIds !== undefined) {
        await vt.donemPlaniDetay.deleteMany({ where: { planId: id } });
      }
      await vt.donemPlani.update({
        where: { id },
        data: {
          durum: yeniDurum,
          dersler:
            temizDersIds !== undefined
              ? { create: temizDersIds.map((dersId) => ({ dersId })) }
              : undefined,
        },
      });
    });

    const guncel = await planiGetir(id);
    return NextResponse.json(guncel);
  } catch (hata) {
    return prismaHatasiniCevir(hata);
  }
}

export async function DELETE(_istek: Request, baglam: Baglam) {
  const { id: hamId } = await baglam.params;
  const id = idCoz(hamId);
  if (!id) return hataYaniti("Geçersiz plan kimliği.", 400);

  try {
    await veritabani.donemPlani.delete({ where: { id } });
    return NextResponse.json({ silindi: true, id });
  } catch (hata) {
    return prismaHatasiniCevir(hata);
  }
}

