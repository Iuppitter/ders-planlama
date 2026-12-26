import { veritabani } from "@/lib/veritabani";

const dersAlanlari = { select: { id: true, kod: true, ad: true, akts: true } };

/** Planın kayıtlı önerilerini yeniden eskiye döner. Plan yoksa null döner. */
export async function onerileriGetir(planId: number) {
  const plan = await veritabani.donemPlani.findUnique({
    where: { id: planId },
    select: {
      oneriler: {
        orderBy: [{ tarih: "desc" }, { id: "desc" }],
        include: {
          uyarilar: { orderBy: { id: "asc" } },
          dersler: {
            orderBy: { id: "asc" },
            include: { ders: dersAlanlari, secilenDers: dersAlanlari, ihlaller: { orderBy: { id: "asc" } } },
          },
        },
      },
    },
  });
  if (!plan) return null;

  return plan.oneriler.map((oneri) => ({
    id: oneri.id,
    ozet: oneri.ozet,
    model: oneri.model,
    istemSurumu: oneri.istemSurumu,
    tarih: oneri.tarih,
    uyarilar: oneri.uyarilar.map((u) => u.metin),
    dersler: oneri.dersler.map((d) => ({
      id: d.id,
      onerilenKod: d.onerilenKod,
      /** Önerilen kod katalogda yoksa null */
      ders: d.ders,
      gerekce: d.gerekce,
      // Adlar docs/analiz/04-ai-tasarimi.md belgesindeki çıktıyla aynıdır.
      dayanaklar: [
        ...(d.hedefDayanagi ? ["HEDEF"] : []),
        ...(d.tamamlananDerslerDayanagi ? ["TAMAMLANAN_DERSLER"] : []),
        ...(d.planKisitlariDayanagi ? ["PLAN_KISITLARI"] : []),
      ],
      karar: d.karar,
      kararTarihi: d.kararTarihi,
      secilenDers: d.secilenDers,
      ihlaller: d.ihlaller.map(({ kuralNo, mesaj }) => ({ kuralNo, mesaj })),
    })),
  }));
}
