import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { createRequire } from "node:module";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const testOrtam = await vi.hoisted(async () => {
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const path = await import("node:path");
  const klasor = mkdtempSync(path.join(tmpdir(), "ders-planlama-oneri-"));
  const url = `file:${path.join(klasor, "test.db")}`;
  process.env.DATABASE_URL = url;
  return { klasor, url };
});

import * as planTekilRota from "@/app/api/planlar/[id]/route";
import * as onerilerRota from "@/app/api/planlar/[id]/oneriler/route";
import { veritabani } from "@/lib/veritabani";
import { ornekVeriYukle } from "../prisma/ornek-veri";

const baglam = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) });
const gecmisIste = (id: number | string) => onerilerRota.GET(new Request("http://localhost"), baglam(id));
const gecmisOku = async (id: number) => {
  const yanit = await gecmisIste(id);
  expect(yanit.status).toBe(200);
  return yanit.json();
};
/** Prisma iç içe kayıtlarda ekleme sırasını korumaz; karşılaştırma için koda göre sıralanır. */
const kodaGore = (dersler: { onerilenKod: string }[]) =>
  [...dersler].sort((a, b) => (a.onerilenKod < b.onerilenKod ? -1 : 1));
const dersId = async (kod: string) => (await veritabani.ders.findUniqueOrThrow({ where: { kod } })).id;

let ornekPlanId: number;
let yeniPlanId: number;

beforeAll(async () => {
  const prisma = createRequire(import.meta.url).resolve("prisma/build/index.js");
  execFileSync(process.execPath, [prisma, "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: testOrtam.url },
    stdio: "pipe",
  });
  await ornekVeriYukle(veritabani);
  ornekPlanId = (await veritabani.donemPlani.findFirstOrThrow()).id;

  const ogrenci = await veritabani.ogrenci.findUniqueOrThrow({ where: { takmaAd: "ornek-ogrenci-1" } });
  const donem = await veritabani.donem.findUniqueOrThrow({ where: { yil_ad: { yil: 2026, ad: "GUZ" } } });
  yeniPlanId = (await veritabani.donemPlani.create({ data: { ogrenciId: ogrenci.id, donemId: donem.id } })).id;
});

afterAll(async () => {
  await veritabani.$disconnect();
  rmSync(testOrtam.klasor, { recursive: true, force: true });
});

describe("Öneri geçmişi (FR-08)", () => {
  it("önerisi olmayan planda boş liste döner", async () => {
    expect(await gecmisOku(yeniPlanId)).toEqual([]);
  });

  it("öneriyi, gerekçeyi, dayanakları, model sürümünü ve kural ihlalini döner (AC-07)", async () => {
    const [oneri, ...digerleri] = await gecmisOku(ornekPlanId);
    expect(digerleri).toEqual([]);
    expect(oneri).toMatchObject({
      ozet: "Web hedefi için uygulama derslerine öncelik verildi.",
      model: "ornek-kayit",
      istemSurumu: "ornek",
      tarih: expect.any(String),
      uyarilar: ["Ders saatleri bilinmediği için çakışma denetlenmedi."],
    });
    expect(kodaGore(oneri.dersler)).toEqual([
      {
        id: expect.any(Number),
        onerilenKod: "ORN206",
        ders: { id: await dersId("ORN206"), kod: "ORN206", ad: "Yazılım Mühendisliği", akts: 5 },
        gerekce: "Web projelerini ekip içinde geliştirme hedefini destekler.",
        dayanaklar: ["HEDEF", "TAMAMLANAN_DERSLER"],
        karar: "BEKLIYOR",
        kararTarihi: null,
        secilenDers: null,
        ihlaller: [],
      },
      {
        id: expect.any(Number),
        onerilenKod: "ORN999",
        ders: null,
        gerekce: "Web hedefiyle ilgili görünüyor.",
        dayanaklar: ["HEDEF"],
        karar: "BEKLIYOR",
        kararTarihi: null,
        secilenDers: null,
        ihlaller: [{ kuralNo: "K-04", mesaj: "ORN999 ders kataloğunda yok." }],
      },
    ]);
  });

  it("her karar türünü tarihiyle geri okur; yeni öneri önce gelir (AC-07)", async () => {
    const kararTarihi = new Date("2026-12-20T10:00:00.000Z");
    const satir = async (kod: string) => ({
      onerilenKod: kod,
      dersId: await dersId(kod),
      gerekce: `${kod} gerekçesi`,
      hedefDayanagi: false,
      tamamlananDerslerDayanagi: false,
      planKisitlariDayanagi: true,
    });
    await veritabani.aiOneri.create({
      data: { planId: yeniPlanId, ozet: "Eski", model: "model-a", istemSurumu: "1", tarih: new Date("2026-12-01") },
    });
    await veritabani.aiOneri.create({
      data: {
        planId: yeniPlanId,
        ozet: "Yeni",
        model: "model-b",
        istemSurumu: "2",
        tarih: new Date("2026-12-19"),
        dersler: {
          create: [
            { ...(await satir("ORN201")), karar: "KABUL", kararTarihi },
            { ...(await satir("ORN204")), karar: "DUZENLENDI", kararTarihi, secilenDersId: await dersId("ORN207") },
            { ...(await satir("ORN205")), karar: "RED", kararTarihi },
          ],
        },
      },
    });

    const gecmis = await gecmisOku(yeniPlanId);
    expect(gecmis.map((o: { model: string; istemSurumu: string }) => [o.model, o.istemSurumu])).toEqual([
      ["model-b", "2"],
      ["model-a", "1"],
    ]);
    const tarih = kararTarihi.toISOString();
    expect(kodaGore(gecmis[0].dersler)).toMatchObject([
      { onerilenKod: "ORN201", karar: "KABUL", kararTarihi: tarih, secilenDers: null, dayanaklar: ["PLAN_KISITLARI"] },
      { onerilenKod: "ORN204", karar: "DUZENLENDI", kararTarihi: tarih, secilenDers: { kod: "ORN207" } },
      { onerilenKod: "ORN205", karar: "RED", kararTarihi: tarih, secilenDers: null },
    ]);
  });

  it("planın dersleri değişince geçmiş korunur ve planlar birbirinin önerisini görmez", async () => {
    const once = await gecmisOku(ornekPlanId);
    const degisen = await planTekilRota.PATCH(
      new Request("http://localhost", { method: "PATCH", body: JSON.stringify({ dersIds: [await dersId("ORN203")] }) }),
      baglam(ornekPlanId),
    );
    expect(degisen.status).toBe(200);
    expect(await gecmisOku(ornekPlanId)).toEqual(once);
    expect(once.map((o: { model: string }) => o.model)).toEqual(["ornek-kayit"]);
  });

  it("geçersiz kimliği ve olmayan planı reddeder", async () => {
    expect((await gecmisIste("abc")).status).toBe(400);
    expect((await gecmisIste(999_999)).status).toBe(404);
  });
});
