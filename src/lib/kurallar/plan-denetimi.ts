import type { PrismaClient } from "@/generated/prisma/client";
import { planiDenetle, type Ihlal } from "./motor";

/** Kayıtlı planı veri tabanındaki güncel bilgilerle denetler. Plan yoksa null döner. */
export async function kayitliPlaniDenetle(
  vt: Pick<PrismaClient, "donemPlani">,
  planId: number,
): Promise<Ihlal[] | null> {
  const plan = await vt.donemPlani.findUnique({
    where: { id: planId },
    include: {
      donem: true,
      dersler: { include: { ders: { include: { onKosullari: { include: { onKosulDers: true } } } } } },
      ogrenci: { include: { kayitlar: { include: { ders: true, donem: true } } } },
    },
  });
  if (!plan) return null;

  return planiDenetle({
    donem: plan.donem,
    dersler: plan.dersler.map(({ ders }) => ({
      kod: ders.kod,
      akts: ders.akts,
      onKosullar: ders.onKosullari.map((o) => o.onKosulDers.kod),
    })),
    gecmis: plan.ogrenci.kayitlar.map((k) => ({ dersKodu: k.ders.kod, durum: k.durum, donem: k.donem })),
  });
}
