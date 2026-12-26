import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { createRequire } from "node:module";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const testOrtam = await vi.hoisted(async () => {
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const path = await import("node:path");
  const klasor = mkdtempSync(path.join(tmpdir(), "ders-planlama-danisman-"));
  const url = `file:${path.join(klasor, "test.db")}`;
  process.env.DATABASE_URL = url;
  return { klasor, url };
});

import * as planTekilRota from "@/app/api/planlar/[id]/route";
import * as degerlendirmeRota from "@/app/api/planlar/[id]/degerlendirmeler/route";
import type { PlanDurumu } from "@/generated/prisma/client";
import { veritabani } from "@/lib/veritabani";
import { ornekVeriYukle } from "../prisma/ornek-veri";

type Rol = "danisman" | "ogrenci";

const baglam = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) });

const istek = (method: string, govde: unknown, rol?: Rol) =>
  new Request("http://localhost/api/planlar", {
    method,
    headers: { "content-type": "application/json", ...(rol ? { "x-rol": rol } : {}) },
    body: JSON.stringify(govde),
  });

const degerlendir = (planId: number | string, govde: unknown, rol: Rol | undefined = "danisman") =>
  degerlendirmeRota.POST(istek("POST", govde, rol), baglam(planId));

const dersId = async (kod: string) => (await veritabani.ders.findUniqueOrThrow({ where: { kod } })).id;

let danismanId: number;
let ogrenciId: number;
let donemId: number;

/** ornek-ogrenci-1 için planı istenen dersler ve durumla baştan kurar. */
async function planKur(kodlar: string[], durum: PlanDurumu = "INCELEMEDE") {
  const plan = await veritabani.donemPlani.create({
    data: { ogrenciId, donemId, durum, dersler: { create: kodlar.map((kod) => ({ ders: { connect: { kod } } })) } },
  });
  return plan.id;
}

const kayitliDurum = async (id: number) => {
  const plan = await veritabani.donemPlani.findUniqueOrThrow({ where: { id }, include: { degerlendirmeler: true } });
  return { durum: plan.durum, degerlendirmeSayisi: plan.degerlendirmeler.length };
};

beforeAll(async () => {
  const prisma = createRequire(import.meta.url).resolve("prisma/build/index.js");
  execFileSync(process.execPath, [prisma, "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: testOrtam.url },
    stdio: "pipe",
  });
  await ornekVeriYukle(veritabani);
  danismanId = (await veritabani.danisman.findFirstOrThrow()).id;
  ogrenciId = (await veritabani.ogrenci.findUniqueOrThrow({ where: { takmaAd: "ornek-ogrenci-1" } })).id;
  donemId = (await veritabani.donem.findUniqueOrThrow({ where: { yil_ad: { yil: 2026, ad: "GUZ" } } })).id;
});

beforeEach(async () => {
  await veritabani.danismanDegerlendirmesi.deleteMany({ where: { plan: { ogrenciId } } });
  await veritabani.donemPlani.deleteMany({ where: { ogrenciId } });
});

afterAll(async () => {
  await veritabani.$disconnect();
  rmSync(testOrtam.klasor, { recursive: true, force: true });
});

describe("Danışman değerlendirmesi (FR-10)", () => {
  it("danışman planı onaylar; karar, yorum ve tarih kaydedilir (AC-14)", async () => {
    const planId = await planKur(["ORN201", "ORN203"]);

    const yanit = await degerlendir(planId, { danismanId, karar: "ONAYLANDI", yorum: "  Uygun görünüyor.  " });
    expect(yanit.status).toBe(201);
    expect((await yanit.json()).durum).toBe("ONAYLANDI");

    // Öğrenci kararı ve yorumu planı açınca görür.
    const okunan = await (await planTekilRota.GET(new Request("http://localhost"), baglam(planId))).json();
    expect(okunan.durum).toBe("ONAYLANDI");
    expect(okunan.degerlendirmeler).toEqual([
      expect.objectContaining({
        karar: "ONAYLANDI",
        yorum: "Uygun görünüyor.",
        tarih: expect.any(String),
        danisman: expect.objectContaining({ id: danismanId }),
      }),
    ]);
  });

  it("onayda yorum isteğe bağlıdır; boş yorum null saklanır", async () => {
    const planId = await planKur(["ORN201"]);
    const yanit = await degerlendir(planId, { danismanId, karar: "ONAYLANDI", yorum: "   " });
    expect(yanit.status).toBe(201);
    expect((await yanit.json()).degerlendirmeler[0].yorum).toBeNull();
  });

  it("danışman yorumla düzeltme ister, yorumsuz istek reddedilir (AC-14)", async () => {
    const planId = await planKur(["ORN201"]);

    for (const yorum of [undefined, null, "", "   "]) {
      expect((await degerlendir(planId, { danismanId, karar: "DUZELTME_ISTENDI", yorum })).status).toBe(400);
    }
    expect(await kayitliDurum(planId)).toEqual({ durum: "INCELEMEDE", degerlendirmeSayisi: 0 });

    const yanit = await degerlendir(planId, { danismanId, karar: "DUZELTME_ISTENDI", yorum: "ORN206 da ekle." });
    expect(yanit.status).toBe(201);
    const plan = await yanit.json();
    expect(plan.durum).toBe("DUZELTME_ISTENDI");
    expect(plan.degerlendirmeler[0]).toMatchObject({ karar: "DUZELTME_ISTENDI", yorum: "ORN206 da ekle." });
  });

  it("öğrenci rolü veya rolsüz istek değerlendirme yapamaz (AC-15)", async () => {
    const planId = await planKur(["ORN201"]);
    const govdeler = [
      { danismanId, karar: "ONAYLANDI" },
      { danismanId, karar: "DUZELTME_ISTENDI", yorum: "Deneme" },
    ];
    for (const govde of govdeler) {
      expect((await degerlendir(planId, govde, "ogrenci")).status).toBe(403);
      expect((await degerlendirmeRota.POST(istek("POST", govde), baglam(planId))).status).toBe(403);
    }
    expect(await kayitliDurum(planId)).toEqual({ durum: "INCELEMEDE", degerlendirmeSayisi: 0 });
  });

  it("32 AKTS'lik plan onaylanamaz, ihlal döner ve plan incelemede kalır (AC-16)", async () => {
    const planId = await planKur(["ORN103", "ORN201", "ORN203", "ORN204", "ORN205", "ORN206"]);

    const yanit = await degerlendir(planId, { danismanId, karar: "ONAYLANDI" });
    expect(yanit.status).toBe(409);
    const { detay } = await yanit.json();
    expect(detay.ihlaller.map((i: { kuralNo: string }) => i.kuralNo)).toEqual(["K-02"]);
    expect(await kayitliDurum(planId)).toEqual({ durum: "INCELEMEDE", degerlendirmeSayisi: 0 });

    // Kurala aykırı plan için düzeltme istenebilir.
    const duzeltme = await degerlendir(planId, { danismanId, karar: "DUZELTME_ISTENDI", yorum: "AKTS'yi azalt." });
    expect(duzeltme.status).toBe(201);
  });

  it("ön koşulu eksik ve dersi olmayan plan onaylanamaz", async () => {
    const onKosulsuz = await planKur(["ORN202"]);
    const yanit = await degerlendir(onKosulsuz, { danismanId, karar: "ONAYLANDI" });
    expect(yanit.status).toBe(409);
    expect((await yanit.json()).detay.ihlaller[0].kuralNo).toBe("K-01");

    await veritabani.donemPlani.delete({ where: { id: onKosulsuz } });
    const bos = await planKur([]);
    expect((await degerlendir(bos, { danismanId, karar: "ONAYLANDI" })).status).toBe(409);
    expect((await kayitliDurum(bos)).durum).toBe("INCELEMEDE");
  });

  it("onaylı planın dersi değişince plan incelemeye döner, eski onay geçmişte kalır (AC-17)", async () => {
    const planId = await planKur(["ORN201", "ORN203"]);
    expect((await degerlendir(planId, { danismanId, karar: "ONAYLANDI" })).status).toBe(201);

    const degisen = await planTekilRota.PATCH(
      istek("PATCH", { dersIds: [await dersId("ORN201")] }, "ogrenci"),
      baglam(planId),
    );
    expect(degisen.status).toBe(200);
    expect(await kayitliDurum(planId)).toEqual({ durum: "INCELEMEDE", degerlendirmeSayisi: 1 });

    const ikinci = await degerlendir(planId, { danismanId, karar: "DUZELTME_ISTENDI", yorum: "Neden çıkardın?" });
    expect((await ikinci.json()).degerlendirmeler.map((d: { karar: string }) => d.karar).sort()).toEqual([
      "DUZELTME_ISTENDI",
      "ONAYLANDI",
    ]);
  });

  it.each(["TASLAK", "DUZELTME_ISTENDI", "ONAYLANDI"] as const)("%s durumundaki plan değerlendirilemez", async (durum) => {
    const planId = await planKur(["ORN201"], durum);
    expect((await degerlendir(planId, { danismanId, karar: "ONAYLANDI" })).status).toBe(409);
    expect(
      (await degerlendir(planId, { danismanId, karar: "DUZELTME_ISTENDI", yorum: "Deneme" })).status,
    ).toBe(409);
    expect(await kayitliDurum(planId)).toEqual({ durum, degerlendirmeSayisi: 0 });
  });

  it("aynı anda gelen iki karardan yalnızca biri kaydedilir", async () => {
    const planId = await planKur(["ORN201"]);
    const yanitlar = await Promise.all([
      degerlendir(planId, { danismanId, karar: "ONAYLANDI" }),
      degerlendir(planId, { danismanId, karar: "DUZELTME_ISTENDI", yorum: "Bekle." }),
    ]);
    expect(yanitlar.map((y) => y.status).sort()).toEqual([201, 409]);
    expect((await kayitliDurum(planId)).degerlendirmeSayisi).toBe(1);
  });

  it("danışman planın derslerini değiştiremez ve planı incelemeye gönderemez", async () => {
    const planId = await planKur(["ORN201"], "TASLAK");
    for (const govde of [{ dersIds: [] }, { durum: "INCELEMEDE" }]) {
      expect((await planTekilRota.PATCH(istek("PATCH", govde, "danisman"), baglam(planId))).status).toBe(403);
    }
    expect((await kayitliDurum(planId)).durum).toBe("TASLAK");
    expect(await veritabani.donemPlaniDetay.count({ where: { planId } })).toBe(1);
  });

  it("geçersiz girdiyi ve olmayan kaydı reddeder", async () => {
    const planId = await planKur(["ORN201"]);
    const duzeltme = { danismanId, karar: "DUZELTME_ISTENDI" };

    expect((await degerlendir("abc", { danismanId, karar: "ONAYLANDI" })).status).toBe(400);
    expect((await degerlendir(planId, { karar: "ONAYLANDI" })).status).toBe(400);
    expect((await degerlendir(planId, { danismanId, karar: "TASLAK" })).status).toBe(400);
    expect((await degerlendir(planId, { ...duzeltme, yorum: 5 })).status).toBe(400);
    expect((await degerlendir(planId, { ...duzeltme, yorum: "a".repeat(501) })).status).toBe(400);
    expect((await degerlendir(999_999, { danismanId, karar: "ONAYLANDI" })).status).toBe(404);
    expect((await degerlendir(planId, { danismanId: 999_999, karar: "ONAYLANDI" })).status).toBe(404);
    expect(await kayitliDurum(planId)).toEqual({ durum: "INCELEMEDE", degerlendirmeSayisi: 0 });

    expect((await degerlendir(planId, { ...duzeltme, yorum: "a".repeat(500) })).status).toBe(201);
  });
});
