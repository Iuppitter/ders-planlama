import { NextResponse } from "next/server";
import {
  danismanGerekli,
  govdeOku,
  hataYaniti,
  idCoz,
  planiGetir,
  pozitifTamSayiMi,
  prismaHatasiniCevir,
} from "@/lib/api/yardimcilar";
import { kayitliPlaniDenetle } from "@/lib/kurallar/plan-denetimi";
import { veritabani } from "@/lib/veritabani";

type Baglam = { params: Promise<{ id: string }> };

const EN_UZUN_YORUM = 500;

/** Danışmanın kararını kaydeder ve planın durumunu değiştirir. Eski değerlendirmeler silinmez. */
export async function POST(istek: Request, baglam: Baglam) {
  const yetkiHatasi = danismanGerekli(istek);
  if (yetkiHatasi) return yetkiHatasi;

  const { id: hamId } = await baglam.params;
  const planId = idCoz(hamId);
  if (!planId) return hataYaniti("Geçersiz plan kimliği.", 400);

  const okunan = await govdeOku(istek);
  if (!okunan.ok) return okunan.yanit;

  const { danismanId, karar, yorum: hamYorum } = okunan.veri;

  if (!pozitifTamSayiMi(danismanId)) {
    return hataYaniti("Geçerli bir danismanId gönderilmelidir.", 400);
  }
  if (karar !== "ONAYLANDI" && karar !== "DUZELTME_ISTENDI") {
    return hataYaniti("Karar ONAYLANDI veya DUZELTME_ISTENDI olmalıdır.", 400);
  }
  if (hamYorum !== undefined && hamYorum !== null && typeof hamYorum !== "string") {
    return hataYaniti("Yorum metin olmalıdır.", 400);
  }
  const yorum = hamYorum?.trim() || null;
  if (yorum && yorum.length > EN_UZUN_YORUM) {
    return hataYaniti(`Yorum en fazla ${EN_UZUN_YORUM} karakter olabilir.`, 400);
  }
  if (karar === "DUZELTME_ISTENDI" && !yorum) {
    return hataYaniti("Düzeltme istemek için yorum yazılmalıdır.", 400);
  }

  try {
    // Denetim ve kayıt aynı işlemde yapılır; arada değişen bir plan onaylanamaz.
    const hata = await veritabani.$transaction(async (vt) => {
      const plan = await vt.donemPlani.findUnique({
        where: { id: planId },
        select: { durum: true, _count: { select: { dersler: true } } },
      });
      if (!plan) return hataYaniti("Plan bulunamadı.", 404);
      if (!(await vt.danisman.findUnique({ where: { id: danismanId } }))) {
        return hataYaniti("Danışman bulunamadı.", 404);
      }
      if (plan.durum !== "INCELEMEDE") {
        return hataYaniti("Yalnızca incelemedeki plan değerlendirilebilir.", 409);
      }

      if (karar === "ONAYLANDI") {
        if (plan._count.dersler === 0) return hataYaniti("Ders içermeyen plan onaylanamaz.", 409);
        const ihlaller = await kayitliPlaniDenetle(vt, planId);
        if (ihlaller?.length) return hataYaniti("Kurala aykırı plan onaylanamaz.", 409, { ihlaller });
      }

      await vt.danismanDegerlendirmesi.create({ data: { planId, danismanId, karar, yorum } });
      await vt.donemPlani.update({ where: { id: planId }, data: { durum: karar } });
      return null;
    });
    if (hata) return hata;

    return NextResponse.json(await planiGetir(planId), { status: 201 });
  } catch (hata) {
    return prismaHatasiniCevir(hata);
  }
}
