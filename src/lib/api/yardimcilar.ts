import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { planiDenetle, type Ihlal } from "@/lib/kurallar/motor";
import { veritabani } from "@/lib/veritabani";

export type Rol = "ogrenci" | "danisman";

export function hataYaniti(mesaj: string, durum = 400, detay?: unknown) {
  return NextResponse.json(detay === undefined ? { hata: mesaj } : { hata: mesaj, detay }, { status: durum });
}

export function rolOku(istek: Request): Rol | null {
  const baslik = istek.headers.get("x-rol")?.trim().toLowerCase();
  if (baslik === "danisman" || baslik === "ogrenci") return baslik;

  const cerez = istek.headers.get("cookie");
  if (cerez) {
    for (const parca of cerez.split(";")) {
      const [anahtar, deger] = parca.trim().split("=");
      if (anahtar === "rol") {
        const temiz = deger?.trim().toLowerCase();
        if (temiz === "danisman" || temiz === "ogrenci") return temiz;
      }
    }
  }
  return null;
}

export function danismanGerekli(istek: Request): NextResponse | null {
  if (rolOku(istek) !== "danisman") {
    return hataYaniti("Bu işlem için danışman yetkisi gerekir.", 403);
  }
  return null;
}

export function idCoz(hamId: string): number | null {
  if (!/^\d+$/.test(hamId)) return null;
  const sayi = Number(hamId);
  return Number.isSafeInteger(sayi) && sayi > 0 ? sayi : null;
}

export function pozitifTamSayiMi(deger: unknown): deger is number {
  return typeof deger === "number" && Number.isInteger(deger) && deger > 0;
}

export async function govdeOku(
  istek: Request,
): Promise<{ ok: true; veri: Record<string, unknown> } | { ok: false; yanit: NextResponse }> {
  try {
    const ham = await istek.json();
    if (!ham || typeof ham !== "object" || Array.isArray(ham)) {
      return { ok: false, yanit: hataYaniti("İstek gövdesi JSON nesnesi olmalıdır.", 400) };
    }
    return { ok: true, veri: ham as Record<string, unknown> };
  } catch {
    return { ok: false, yanit: hataYaniti("Geçersiz JSON gövdesi.", 400) };
  }
}

export function prismaHatasiniCevir(hata: unknown): NextResponse {
  if (hata instanceof Prisma.PrismaClientKnownRequestError) {
    if (hata.code === "P2002") {
      return hataYaniti("Bu benzersiz değere sahip bir kayıt zaten var.", 409);
    }
    if (hata.code === "P2003") {
      return hataYaniti("İlişkili kayıt bulunduğu veya hedef kayıt olmadığı için işlem yapılamadı.", 409);
    }
    if (hata.code === "P2025") {
      return hataYaniti("Kayıt bulunamadı.", 404);
    }
  }
  const mesaj = hata instanceof Error ? hata.message : "";
  if (mesaj.includes("CHECK constraint failed")) {
    return hataYaniti("Gönderilen alanlar veri tabanı kısıtlarına uymuyor.", 400);
  }
  if (mesaj.includes("FOREIGN KEY constraint failed")) {
    return hataYaniti("İlişkili kayıt bulunduğu veya hedef kayıt olmadığı için işlem yapılamadı.", 409);
  }
  return hataYaniti("Beklenmeyen sunucu hatası.", 500);
}

export const planDetayliInclude = {
  ogrenci: {
    include: {
      kayitlar: {
        include: { ders: true, donem: true },
      },
    },
  },
  donem: true,
  dersler: {
    include: {
      ders: {
        include: {
          onKosullari: {
            include: { onKosulDers: true },
          },
        },
      },
    },
  },
  degerlendirmeler: {
    include: { danisman: true },
    orderBy: { tarih: "desc" as const },
  },
} satisfies Prisma.DonemPlaniInclude;

type DetayliPlan = Prisma.DonemPlaniGetPayload<{ include: typeof planDetayliInclude }>;

export function planiBicimlendir(plan: DetayliPlan) {
  const dersler = plan.dersler
    .map(({ ders }) => ({
      id: ders.id,
      kod: ders.kod,
      ad: ders.ad,
      akts: ders.akts,
      onKosullar: ders.onKosullari.map((o) => ({
        id: o.onKosulDers.id,
        kod: o.onKosulDers.kod,
        ad: o.onKosulDers.ad,
      })),
    }))
    .sort((a, b) => (a.kod < b.kod ? -1 : a.kod > b.kod ? 1 : 0));

  const toplamAkts = dersler.reduce((t, d) => t + d.akts, 0);
  const ihlaller: Ihlal[] = planiDenetle({
    donem: plan.donem,
    dersler: dersler.map((d) => ({
      kod: d.kod,
      akts: d.akts,
      onKosullar: d.onKosullar.map((o) => o.kod),
    })),
    gecmis: plan.ogrenci.kayitlar.map((k) => ({
      dersKodu: k.ders.kod,
      durum: k.durum,
      donem: k.donem,
    })),
  });

  return {
    id: plan.id,
    ogrenciId: plan.ogrenciId,
    donemId: plan.donemId,
    durum: plan.durum,
    olusturulma: plan.olusturulma,
    guncellenme: plan.guncellenme,
    ogrenci: {
      id: plan.ogrenci.id,
      takmaAd: plan.ogrenci.takmaAd,
      hedef: plan.ogrenci.hedef,
      seviye: plan.ogrenci.seviye,
    },
    donem: plan.donem,
    dersler,
    toplamAkts,
    ihlaller,
    degerlendirmeler: plan.degerlendirmeler.map((d) => ({
      id: d.id,
      karar: d.karar,
      yorum: d.yorum,
      tarih: d.tarih,
      danisman: d.danisman,
    })),
  };
}

export async function planiGetir(planId: number) {
  const plan = await veritabani.donemPlani.findUnique({
    where: { id: planId },
    include: planDetayliInclude,
  });
  return plan ? planiBicimlendir(plan) : null;
}

