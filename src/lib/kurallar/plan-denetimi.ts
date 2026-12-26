import type { PrismaClient } from "@/generated/prisma/client";
import { planiDenetle, type Ihlal } from "./motor";

const onKosullarla = { onKosullari: { include: { onKosulDers: true } } } as const;

export type OneriIhlali = { kuralNo: "K-01" | "K-02" | "K-03" | "K-04"; mesaj: string };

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

/**
 * AI'nin önerdiği tek bir ders kodunu kayıtlı plana göre K-01–K-04 kurallarıyla denetler (AC-05).
 * Katalogda olmayan kod için K-04 döner; plandaki diğer derslerin mevcut ihlalleri bu öneriye yazılmaz.
 */
export async function oneriDersiniDenetle(
  vt: Pick<PrismaClient, "donemPlani" | "ders">,
  planId: number,
  dersKodu: string,
): Promise<{ dersId: number | null; ihlaller: OneriIhlali[] }> {
  const ders = await vt.ders.findUnique({ where: { kod: dersKodu }, select: { id: true, kod: true } });
  if (!ders) {
    return {
      dersId: null,
      ihlaller: [{ kuralNo: "K-04", mesaj: `${dersKodu} ders kataloğunda yok.` }],
    };
  }

  const tumIhlaller = (await kayitliPlaniDenetle(vt, planId, ders.id)) ?? [];
  const ihlaller: OneriIhlali[] = tumIhlaller
    .filter((i) => i.dersKodlari.includes(ders.kod))
    .map(({ kuralNo, mesaj }) => ({ kuralNo, mesaj }));

  return { dersId: ders.id, ihlaller };
}
