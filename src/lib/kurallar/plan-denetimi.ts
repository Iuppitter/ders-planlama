import type { PrismaClient } from "@/generated/prisma/client";
import { planiDenetle, type Ihlal } from "./motor";

const onKosullarla = { onKosullari: { include: { onKosulDers: true } } } as const;

/**
 * Kayıtlı planı veri tabanındaki güncel bilgilerle denetler. Plan yoksa null döner.
 * ekDersId verilirse plan, o ders eklenmiş gibi denetlenir; plan değişmez.
 */
export async function kayitliPlaniDenetle(
  vt: Pick<PrismaClient, "donemPlani" | "ders">,
  planId: number,
  ekDersId?: number,
): Promise<Ihlal[] | null> {
  const plan = await vt.donemPlani.findUnique({
    where: { id: planId },
    include: {
      donem: true,
      dersler: { include: { ders: { include: onKosullarla } } },
      ogrenci: { include: { kayitlar: { include: { ders: true, donem: true } } } },
    },
  });
  if (!plan) return null;

  const dersler = plan.dersler.map(({ ders }) => ders);
  if (ekDersId !== undefined) {
    dersler.push(await vt.ders.findUniqueOrThrow({ where: { id: ekDersId }, include: onKosullarla }));
  }

  return planiDenetle({
    donem: plan.donem,
    dersler: dersler.map((ders) => ({
      kod: ders.kod,
      akts: ders.akts,
      onKosullar: ders.onKosullari.map((o) => o.onKosulDers.kod),
    })),
    gecmis: plan.ogrenci.kayitlar.map((k) => ({ dersKodu: k.ders.kod, durum: k.durum, donem: k.donem })),
  });
}
