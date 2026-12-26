import { NextResponse } from "next/server";
import { onerileriGetir } from "@/lib/api/oneriler";
import {
  govdeOku,
  hataYaniti,
  idCoz,
  planiGetir,
  pozitifTamSayiMi,
  prismaHatasiniCevir,
  rolOku,
} from "@/lib/api/yardimcilar";
import { kayitliPlaniDenetle } from "@/lib/kurallar/plan-denetimi";
import { veritabani } from "@/lib/veritabani";

type Baglam = { params: Promise<{ id: string }> };

/**
 * Öğrencinin önerilen tek bir ders için kararını kaydeder (FR-07, FR-08).
 * KABUL önerilen dersi, DUZENLENDI öğrencinin seçtiği dersi plana ekler; RED planı değiştirmez.
 */
export async function PATCH(istek: Request, baglam: Baglam) {
  if (rolOku(istek) === "danisman") {
    return hataYaniti("Öneriye yalnızca öğrenci karar verebilir.", 403);
  }

  const { id: hamId } = await baglam.params;
  const id = idCoz(hamId);
  if (!id) return hataYaniti("Geçersiz öneri kimliği.", 400);

  const okunan = await govdeOku(istek);
  if (!okunan.ok) return okunan.yanit;

  const { karar, secilenDersId } = okunan.veri;
  if (karar !== "KABUL" && karar !== "DUZENLENDI" && karar !== "RED") {
    return hataYaniti("Karar KABUL, DUZENLENDI veya RED olmalıdır.", 400);
  }
  if (karar === "DUZENLENDI" && !pozitifTamSayiMi(secilenDersId)) {
    return hataYaniti("Öneriyi düzenlemek için geçerli bir secilenDersId gönderilmelidir.", 400);
  }
  if (karar !== "DUZENLENDI" && secilenDersId !== undefined && secilenDersId !== null) {
    return hataYaniti("secilenDersId yalnızca DUZENLENDI kararıyla gönderilir.", 400);
  }
  const secilen = karar === "DUZENLENDI" ? (secilenDersId as number) : null;

  try {
    // Denetim, karar ve plana ekleme aynı işlemde yapılır; biri olmazsa hiçbiri kaydedilmez.
    const sonuc = await veritabani.$transaction(async (vt) => {
      const oneriDersi = await vt.aiOneriDersi.findUnique({
        where: { id },
        include: { oneri: { include: { plan: true } } },
      });
      if (!oneriDersi) return hataYaniti("Öneri bulunamadı.", 404);
      if (oneriDersi.karar !== "BEKLIYOR") return hataYaniti("Bu öneriye daha önce karar verildi.", 409);

      const { plan } = oneriDersi.oneri;
      if (karar !== "RED") {
        const eklenecekId = secilen ?? oneriDersi.dersId;
        if (eklenecekId === null) return hataYaniti("Ders kataloğunda olmayan öneri kabul edilemez.", 409);
        if (secilen !== null && secilen === oneriDersi.dersId) {
          return hataYaniti("Önerilen dersi seçmek için KABUL kararı gönderilmelidir.", 400);
        }
        const ders = await vt.ders.findUnique({ where: { id: eklenecekId } });
        if (!ders) return hataYaniti("Seçilen ders bulunamadı.", 404);

        // Planda önceden bulunan başka bir dersin ihlali, uygun bir önerinin eklenmesini engellemez.
        const ihlaller = (await kayitliPlaniDenetle(vt, plan.id, eklenecekId))?.filter((i) =>
          i.dersKodlari.includes(ders.kod),
        );
        if (ihlaller?.length) return hataYaniti("Kurala aykırı ders plana eklenemez.", 409, { ihlaller });

        await vt.donemPlani.update({
          where: { id: plan.id },
          data: {
            // AC-17: Onaylı planda ders değişince durum yeniden İncelemede olur.
            durum: plan.durum === "ONAYLANDI" ? "INCELEMEDE" : plan.durum,
            dersler: { create: { dersId: eklenecekId } },
          },
        });
      }

      await vt.aiOneriDersi.update({
        where: { id },
        data: { karar, kararTarihi: new Date(), secilenDersId: secilen },
      });
      return plan.id;
    });
    if (typeof sonuc !== "number") return sonuc;

    const [plan, oneriler] = await Promise.all([planiGetir(sonuc), onerileriGetir(sonuc)]);
    return NextResponse.json({ plan, oneriler });
  } catch (hata) {
    return prismaHatasiniCevir(hata);
  }
}
