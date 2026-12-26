import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { createRequire } from "node:module";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const testOrtam = await vi.hoisted(async () => {
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const path = await import("node:path");
  const klasor = mkdtempSync(path.join(tmpdir(), "ders-planlama-karar-"));
  const url = `file:${path.join(klasor, "test.db")}`;
  process.env.DATABASE_URL = url;
  return { klasor, url };
});

import * as kararRota from "@/app/api/oneri-dersleri/[id]/route";
import * as onerilerRota from "@/app/api/planlar/[id]/oneriler/route";
import { veritabani } from "@/lib/veritabani";
import { ornekVeriYukle } from "../prisma/ornek-veri";

const baglam = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) });
const kararVer = (id: number | string, govde: unknown, rol = "ogrenci") =>
  kararRota.PATCH(
    new Request("http://localhost", { method: "PATCH", headers: { "x-rol": rol }, body: JSON.stringify(govde) }),
    baglam(id),
  );

const dersIdleri = new Map<string, number>();
const dersId = (kod: string) => dersIdleri.get(kod)!;
let ogrenciId: number;
let donemId: number;
let planId: number;

/** Planı baştan kurar. Öğrenci 1, ORN101, ORN102 ve ORN104'ü geçti; ORN103'ten kaldı. */
async function planKur(kodlar: string[], durum: "TASLAK" | "ONAYLANDI" = "TASLAK") {
  await veritabani.donemPlani.deleteMany({ where: { ogrenciId } });
  const plan = await veritabani.donemPlani.create({
    data: { ogrenciId, donemId, durum, dersler: { create: kodlar.map((kod) => ({ dersId: dersId(kod) })) } },
  });
  planId = plan.id;
}

async function oner(kod: string) {
  const oneri = await veritabani.aiOneri.create({
    data: {
      planId,
      ozet: "Özet",
      model: "test-model",
      istemSurumu: "1",
      dersler: {
        create: {
          onerilenKod: kod,
          dersId: dersIdleri.get(kod) ?? null,
          gerekce: `${kod} gerekçesi`,
          hedefDayanagi: true,
          tamamlananDerslerDayanagi: false,
          planKisitlariDayanagi: false,
        },
      },
    },
    include: { dersler: true },
  });
  return oneri.dersler[0].id;
}

const plandakiler = async () => {
  const plan = await veritabani.donemPlani.findUniqueOrThrow({
    where: { id: planId },
    include: { dersler: { include: { ders: true } } },
  });
  return { durum: plan.durum, kodlar: plan.dersler.map((d) => d.ders.kod).sort() };
};
const kayitliKarar = async (id: number) => (await veritabani.aiOneriDersi.findUniqueOrThrow({ where: { id } })).karar;

beforeAll(async () => {
  const prisma = createRequire(import.meta.url).resolve("prisma/build/index.js");
  execFileSync(process.execPath, [prisma, "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: testOrtam.url },
    stdio: "pipe",
  });
  await ornekVeriYukle(veritabani);
  for (const { kod, id } of await veritabani.ders.findMany()) dersIdleri.set(kod, id);
  ogrenciId = (await veritabani.ogrenci.findUniqueOrThrow({ where: { takmaAd: "ornek-ogrenci-1" } })).id;
  donemId = (await veritabani.donem.findUniqueOrThrow({ where: { yil_ad: { yil: 2026, ad: "GUZ" } } })).id;
});

beforeEach(() => planKur(["ORN203"]));

afterAll(async () => {
  await veritabani.$disconnect();
  rmSync(testOrtam.klasor, { recursive: true, force: true });
});

describe("Öneri kararı (FR-07, FR-08)", () => {
  it("kabul edilen ve düzenlenen ders plana girer, reddedilen girmez (AC-13)", async () => {
    const [kabul, duzenle, ret] = [await oner("ORN201"), await oner("ORN204"), await oner("ORN205")];

    const yanit = await kararVer(kabul, { karar: "KABUL" });
    expect(yanit.status).toBe(200);
    expect((await yanit.json()).plan.dersler.map((d: { kod: string }) => d.kod)).toEqual(["ORN201", "ORN203"]);
    expect((await kararVer(duzenle, { karar: "DUZENLENDI", secilenDersId: dersId("ORN207") })).status).toBe(200);
    expect((await kararVer(ret, { karar: "RED" })).status).toBe(200);

    expect(await plandakiler()).toEqual({ durum: "TASLAK", kodlar: ["ORN201", "ORN203", "ORN207"] });
  });

  it("verilen karar, gerekçe ve model sürümü geçmişten geri okunur (AC-07)", async () => {
    const id = await oner("ORN204");
    await kararVer(id, { karar: "DUZENLENDI", secilenDersId: dersId("ORN207") });

    const [oneri] = await (await onerilerRota.GET(new Request("http://localhost"), baglam(planId))).json();
    expect(oneri).toMatchObject({
      model: "test-model",
      istemSurumu: "1",
      dersler: [
        {
          onerilenKod: "ORN204",
          gerekce: "ORN204 gerekçesi",
          karar: "DUZENLENDI",
          kararTarihi: expect.any(String),
          secilenDers: { kod: "ORN207" },
        },
      ],
    });
  });

  it("katalogda olmayan ve ön koşulu eksik öneri plana eklenemez, ama reddedilebilir", async () => {
    const [katalogDisi, onKosulsuz] = [await oner("ORN999"), await oner("ORN202")];

    expect((await kararVer(katalogDisi, { karar: "KABUL" })).status).toBe(409);
    const yanit = await kararVer(onKosulsuz, { karar: "KABUL" });
    expect(yanit.status).toBe(409);
    expect((await yanit.json()).detay.ihlaller.map((i: { kuralNo: string }) => i.kuralNo)).toEqual(["K-01"]);
    expect(await plandakiler()).toEqual({ durum: "TASLAK", kodlar: ["ORN203"] });
    expect([await kayitliKarar(katalogDisi), await kayitliKarar(onKosulsuz)]).toEqual(["BEKLIYOR", "BEKLIYOR"]);

    expect((await kararVer(katalogDisi, { karar: "RED" })).status).toBe(200);
  });

  it("AKTS sınırını aşan, geçilmiş veya planda olan ders eklenemez", async () => {
    await planKur(["ORN103", "ORN201", "ORN203", "ORN204", "ORN205"]); // 27 AKTS
    const beklenenler = [
      ["ORN206", ["K-02"]],
      ["ORN102", ["K-02", "K-03"]],
      ["ORN201", ["K-03"]],
    ] as const;
    for (const [kod, kurallar] of beklenenler) {
      const yanit = await kararVer(await oner(kod), { karar: "KABUL" });
      expect(yanit.status, kod).toBe(409);
      expect((await yanit.json()).detay.ihlaller.map((i: { kuralNo: string }) => i.kuralNo)).toEqual(kurallar);
    }
    expect((await plandakiler()).kodlar).toHaveLength(5);
  });

  it("öğrencinin seçtiği ders de kurallardan geçer", async () => {
    const id = await oner("ORN204");
    expect((await kararVer(id, { karar: "DUZENLENDI", secilenDersId: dersId("ORN202") })).status).toBe(409);
    expect(await kayitliKarar(id)).toBe("BEKLIYOR");
  });

  it("plandaki başka bir dersin ihlali uygun öneriyi engellemez", async () => {
    await planKur(["ORN202"]); // Ön koşulu eksik
    expect((await kararVer(await oner("ORN201"), { karar: "KABUL" })).status).toBe(200);
    expect((await plandakiler()).kodlar).toEqual(["ORN201", "ORN202"]);
  });

  it("onaylı plana ders eklenince plan incelemeye döner, ret planı etkilemez (AC-17)", async () => {
    await planKur(["ORN203"], "ONAYLANDI");
    await kararVer(await oner("ORN204"), { karar: "RED" });
    expect((await plandakiler()).durum).toBe("ONAYLANDI");
    await kararVer(await oner("ORN201"), { karar: "KABUL" });
    expect((await plandakiler()).durum).toBe("INCELEMEDE");
  });

  it("karar bir kez verilir; aynı anda gelen iki karardan biri kaydedilir", async () => {
    const id = await oner("ORN201");
    const yanitlar = await Promise.all([kararVer(id, { karar: "KABUL" }), kararVer(id, { karar: "RED" })]);
    expect(yanitlar.map((y) => y.status).sort()).toEqual([200, 409]);
    expect((await kararVer(id, { karar: "RED" })).status).toBe(409);
    expect((await plandakiler()).kodlar.includes("ORN201")).toBe((await kayitliKarar(id)) === "KABUL");
  });

  it("danışman öneriye karar veremez", async () => {
    const id = await oner("ORN201");
    expect((await kararVer(id, { karar: "KABUL" }, "danisman")).status).toBe(403);
    expect(await kayitliKarar(id)).toBe("BEKLIYOR");
  });

  it("geçersiz girdiyi ve olmayan kaydı reddeder", async () => {
    const id = await oner("ORN201");
    expect((await kararVer("abc", { karar: "RED" })).status).toBe(400);
    expect((await kararVer(id, { karar: "BEKLIYOR" })).status).toBe(400);
    expect((await kararVer(id, { karar: "DUZENLENDI" })).status).toBe(400);
    expect((await kararVer(id, { karar: "KABUL", secilenDersId: dersId("ORN207") })).status).toBe(400);
    expect((await kararVer(id, { karar: "DUZENLENDI", secilenDersId: dersId("ORN201") })).status).toBe(400);
    expect((await kararVer(id, { karar: "DUZENLENDI", secilenDersId: 999_999 })).status).toBe(404);
    expect((await kararVer(999_999, { karar: "RED" })).status).toBe(404);
    expect(await kayitliKarar(id)).toBe("BEKLIYOR");
  });
});
