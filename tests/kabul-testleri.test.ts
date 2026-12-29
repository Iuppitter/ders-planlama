import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { createRequire } from "node:module";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const testOrtam = await vi.hoisted(async () => {
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const path = await import("node:path");
  const klasor = mkdtempSync(path.join(tmpdir(), "ders-planlama-kabul-"));
  const url = `file:${path.join(klasor, "test.db")}`;
  process.env.DATABASE_URL = url;
  return { klasor, url };
});

import * as degerlendirmeRota from "@/app/api/planlar/[id]/degerlendirmeler/route";
import * as kararRota from "@/app/api/oneri-dersleri/[id]/route";
import * as onerilerRota from "@/app/api/planlar/[id]/oneriler/route";
import * as planlarRota from "@/app/api/planlar/route";
import * as planTekilRota from "@/app/api/planlar/[id]/route";
import { veritabani } from "@/lib/veritabani";
import { ornekVeriYukle } from "../prisma/ornek-veri";
import ornekYanit from "./veriler/ornek-gemini-yaniti.json";

const baglam = (id: number) => ({ params: Promise.resolve({ id: String(id) }) });
const jsonIstek = (metot: string, govde?: unknown, rol?: string) =>
  new Request("http://localhost", {
    method: metot,
    headers: {
      ...(govde !== undefined ? { "content-type": "application/json" } : {}),
      ...(rol ? { "x-rol": rol } : {}),
    },
    ...(govde !== undefined ? { body: JSON.stringify(govde) } : {}),
  });

const geminiFetch = vi.fn<typeof fetch>();
const jsonYanit = (govde: unknown, durum = 200) => new Response(JSON.stringify(govde), { status: durum });
const modelYaziyor = (icerik: unknown) =>
  geminiFetch.mockImplementation(async () =>
    jsonYanit({
      candidates: [
        { content: { parts: [{ text: JSON.stringify(icerik) }] }, finishReason: "STOP" },
      ],
    }),
  );

const dersIdleri = new Map<string, number>();
const dersId = (kod: string) => dersIdleri.get(kod)!;
let ogrenciId: number;
let danismanId: number;
let donemId: number;

beforeAll(async () => {
  const prisma = createRequire(import.meta.url).resolve("prisma/build/index.js");
  execFileSync(process.execPath, [prisma, "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: testOrtam.url },
    stdio: "pipe",
  });
  await ornekVeriYukle(veritabani);
  for (const { kod, id } of await veritabani.ders.findMany()) dersIdleri.set(kod, id);
  ogrenciId = (await veritabani.ogrenci.findUniqueOrThrow({ where: { takmaAd: "ornek-ogrenci-1" } })).id;
  danismanId = (await veritabani.danisman.findUniqueOrThrow({ where: { takmaAd: "ornek-danisman-1" } })).id;
  donemId = (await veritabani.donem.findUniqueOrThrow({ where: { yil_ad: { yil: 2026, ad: "GUZ" } } })).id;
});

beforeEach(async () => {
  vi.stubGlobal("fetch", geminiFetch);
  vi.stubEnv("GEMINI_API_KEY", "kabul-test-anahtari");
  vi.stubEnv("GEMINI_MODEL", "gemini-3.5-flash-lite");
  vi.spyOn(console, "error").mockImplementation(() => {});
  geminiFetch.mockImplementation(async () => jsonYanit(ornekYanit));
  await veritabani.donemPlani.deleteMany({ where: { ogrenciId } });
});

afterEach(() => {
  geminiFetch.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

afterAll(async () => {
  await veritabani.$disconnect();
  rmSync(testOrtam.klasor, { recursive: true, force: true });
});

describe("P3-19 Uçtan uca kabul testleri (#25)", () => {
  it("AC-01..AC-03: plan kurar, ön koşul ve 32/30 AKTS sınırını denetler", async () => {
    const olustur = await planlarRota.POST(
      jsonIstek("POST", { ogrenciId, donemId, dersIds: [dersId("ORN201"), dersId("ORN203")] }, "ogrenci"),
    );
    expect(olustur.status).toBe(201);
    const plan = await olustur.json();
    expect(plan.dersler.map((d: { kod: string }) => d.kod)).toEqual(["ORN201", "ORN203"]);
    expect(plan.ihlaller).toEqual([]);

    // AC-02: ORN103 geçilmeden ORN202 eklenir -> K-01
    const onKosulsuz = await planTekilRota.PATCH(
      jsonIstek("PATCH", { dersIds: [dersId("ORN201"), dersId("ORN202")] }, "ogrenci"),
      baglam(plan.id),
    );
    expect((await onKosulsuz.json()).ihlaller).toEqual([
      { kuralNo: "K-01", dersKodlari: ["ORN202"], mesaj: "ORN202 için önce ORN103 dersini geçmelisiniz." },
    ]);

    // AC-03: 32 AKTS aşımı (K-02) ve 30 AKTS tam sınır (temiz)
    const asim = await planTekilRota.PATCH(
      jsonIstek(
        "PATCH",
        {
          dersIds: ["ORN103", "ORN201", "ORN203", "ORN204", "ORN205", "ORN206"].map(dersId),
        },
        "ogrenci",
      ),
      baglam(plan.id),
    );
    const asimPlan = await asim.json();
    expect(asimPlan.toplamAkts).toBe(32);
    expect(asimPlan.ihlaller[0]).toMatchObject({
      kuralNo: "K-02",
      mesaj: "Plan 32 AKTS; bu dönemin sınırı 30 AKTS.",
    });

    const tamSinir = await planTekilRota.PATCH(
      jsonIstek(
        "PATCH",
        {
          dersIds: ["ORN103", "ORN201", "ORN203", "ORN204", "ORN205", "ORN207"].map(dersId),
        },
        "ogrenci",
      ),
      baglam(plan.id),
    );
    const sinirPlan = await tamSinir.json();
    expect(sinirPlan.toplamAkts).toBe(30);
    expect(sinirPlan.ihlaller).toEqual([]);
  });

  it("AC-04..AC-07 & danışman akışı: AI önerisi, kural engeli, hata akışı, onay ve yeniden inceleme", async () => {
    const plan = await (
      await planlarRota.POST(jsonIstek("POST", { ogrenciId, donemId, dersIds: [dersId("ORN203")] }, "ogrenci"))
    ).json();

    // AC-04: Hedefe göre gerekçeli AI önerisi
    const oneriYanit = await onerilerRota.POST(jsonIstek("POST", undefined, "ogrenci"), baglam(plan.id));
    expect(oneriYanit.status).toBe(201);
    const { oneri } = await oneriYanit.json();
    expect(oneri.dersler[0].onerilenKod).toBe("ORN205");
    expect(oneri.dersler[0].ihlaller).toEqual([]);

    // AC-07 & AC-13: Kabul edilen ders plana girer, geçmişte saklanır
    const kabul = await kararRota.PATCH(
      jsonIstek("PATCH", { karar: "KABUL" }, "ogrenci"),
      baglam(oneri.dersler[0].id),
    );
    expect(kabul.status).toBe(200);
    const gecmis = await (await onerilerRota.GET(jsonIstek("GET"), baglam(plan.id))).json();
    expect(gecmis[0].dersler[0]).toMatchObject({ karar: "KABUL", onerilenKod: "ORN205" });

    // AC-05: Katalog dışı ve ön koşulsuz sahte öneri işaretlenir ve eklenemez
    modelYaziyor({
      ozet: "Hatalı öneri.",
      oneriler: [
        { dersKodu: "ORN999", gerekce: "Katalog dışı", dayanaklar: ["HEDEF"] },
        { dersKodu: "ORN202", gerekce: "Ön koşulsuz", dayanaklar: ["HEDEF"] },
      ],
      uyarilar: [],
    });
    const hatali = await (await onerilerRota.POST(jsonIstek("POST", undefined, "ogrenci"), baglam(plan.id))).json();
    expect(hatali.oneri.dersler[0].ihlaller[0].kuralNo).toBe("K-04");
    expect(hatali.oneri.dersler[1].ihlaller[0].kuralNo).toBe("K-01");
    expect(
      (await kararRota.PATCH(jsonIstek("PATCH", { karar: "KABUL" }, "ogrenci"), baglam(hatali.oneri.dersler[0].id)))
        .status,
    ).toBe(409);

    // AC-06: AI servisi kapalıyken plan bozulmaz, elle ders eklenir
    geminiFetch.mockRejectedValueOnce(new TypeError("offline"));
    expect((await onerilerRota.POST(jsonIstek("POST", undefined, "ogrenci"), baglam(plan.id))).status).toBe(503);
    const elle = await planTekilRota.PATCH(
      jsonIstek("PATCH", { dersIds: [dersId("ORN203"), dersId("ORN205"), dersId("ORN201")], durum: "INCELEMEDE" }, "ogrenci"),
      baglam(plan.id),
    );
    expect(elle.status).toBe(200);
    expect((await elle.json()).durum).toBe("INCELEMEDE");

    // AC-15: Öğrenci onaylayamaz
    expect(
      (
        await degerlendirmeRota.POST(
          jsonIstek("POST", { danismanId, karar: "ONAYLANDI" }, "ogrenci"),
          baglam(plan.id),
        )
      ).status,
    ).toBe(403);

    // AC-14: Danışman yorumsuz düzeltme isteyemez, yorumla ister; ardından yeniden gönderilip onaylanır
    expect(
      (
        await degerlendirmeRota.POST(
          jsonIstek("POST", { danismanId, karar: "DUZELTME_ISTENDI" }, "danisman"),
          baglam(plan.id),
        )
      ).status,
    ).toBe(400);

    const duzeltme = await degerlendirmeRota.POST(
      jsonIstek("POST", { danismanId, karar: "DUZELTME_ISTENDI", yorum: "ORN207 de eklenebilir." }, "danisman"),
      baglam(plan.id),
    );
    expect(duzeltme.status).toBe(201);
    expect((await duzeltme.json()).durum).toBe("DUZELTME_ISTENDI");

    await planTekilRota.PATCH(jsonIstek("PATCH", { durum: "INCELEMEDE" }, "ogrenci"), baglam(plan.id));
    const onay = await degerlendirmeRota.POST(
      jsonIstek("POST", { danismanId, karar: "ONAYLANDI", yorum: "Plan uygun." }, "danisman"),
      baglam(plan.id),
    );
    expect(onay.status).toBe(201);
    expect((await onay.json()).durum).toBe("ONAYLANDI");

    // AC-17: Onaylı planın dersi değişince INCELEMEDE olur, onay geçmişte kalır
    const degisim = await planTekilRota.PATCH(
      jsonIstek("PATCH", { dersIds: [dersId("ORN203"), dersId("ORN205")] }, "ogrenci"),
      baglam(plan.id),
    );
    const sonPlan = await degisim.json();
    expect(sonPlan.durum).toBe("INCELEMEDE");
    expect(sonPlan.degerlendirmeler).toHaveLength(2);
  });
});
