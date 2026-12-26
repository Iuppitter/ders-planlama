import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { createRequire } from "node:module";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const testOrtam = await vi.hoisted(async () => {
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const path = await import("node:path");
  const klasor = mkdtempSync(path.join(tmpdir(), "ders-planlama-api-"));
  const url = `file:${path.join(klasor, "test.db")}`;
  process.env.DATABASE_URL = url;
  return { klasor, url };
});

import * as derslerRota from "@/app/api/dersler/route";
import * as dersTekilRota from "@/app/api/dersler/[id]/route";
import * as donemlerRota from "@/app/api/donemler/route";
import * as donemTekilRota from "@/app/api/donemler/[id]/route";
import * as ogrencilerRota from "@/app/api/ogrenciler/route";
import * as ogrenciTekilRota from "@/app/api/ogrenciler/[id]/route";
import * as planlarRota from "@/app/api/planlar/route";
import * as planTekilRota from "@/app/api/planlar/[id]/route";
import { veritabani } from "@/lib/veritabani";
import { ornekVeriYukle } from "../prisma/ornek-veri";

const jsonIstek = (url: string, method: string, body?: unknown, rol?: "danisman" | "ogrenci") =>
  new Request(url, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(rol ? { "x-rol": rol } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

const baglam = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) });

beforeAll(async () => {
  const prisma = createRequire(import.meta.url).resolve("prisma/build/index.js");
  execFileSync(process.execPath, [prisma, "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: testOrtam.url },
    stdio: "pipe",
  });
  await ornekVeriYukle(veritabani);
});

afterAll(async () => {
  await veritabani.$disconnect();
  rmSync(testOrtam.klasor, { recursive: true, force: true });
});

describe("Öğrenci API (FR-01)", () => {
  it("öğrenci ekler, okur, günceller, boş hedefi reddeder ve siler (AC-09)", async () => {
    const listeYanit = await ogrencilerRota.GET();
    expect(listeYanit.status).toBe(200);
    const liste = await listeYanit.json();
    expect(liste.length).toBeGreaterThanOrEqual(2);

    const olusturYanit = await ogrencilerRota.POST(
      jsonIstek("http://localhost/api/ogrenciler", "POST", {
        takmaAd: "ornek-ogrenci-test",
        hedef: "Sistem programlama öğrenmek",
        seviye: 3,
      }),
    );
    expect(olusturYanit.status).toBe(201);
    const olusturulan = await olusturYanit.json();
    expect(olusturulan.takmaAd).toBe("ornek-ogrenci-test");

    const okuYanit = await ogrenciTekilRota.GET(
      new Request(`http://localhost/api/ogrenciler/${olusturulan.id}`),
      baglam(olusturulan.id),
    );
    expect(okuYanit.status).toBe(200);
    const okunan = await okuYanit.json();
    expect(okunan.hedef).toBe("Sistem programlama öğrenmek");

    const guncelleYanit = await ogrenciTekilRota.PATCH(
      jsonIstek(`http://localhost/api/ogrenciler/${olusturulan.id}`, "PATCH", {
        hedef: "Gömülü sistemler",
        seviye: 4,
      }),
      baglam(olusturulan.id),
    );
    expect(guncelleYanit.status).toBe(200);
    expect((await guncelleYanit.json()).hedef).toBe("Gömülü sistemler");

    const bosHedefYanit = await ogrenciTekilRota.PATCH(
      jsonIstek(`http://localhost/api/ogrenciler/${olusturulan.id}`, "PATCH", { hedef: "   " }),
      baglam(olusturulan.id),
    );
    expect(bosHedefYanit.status).toBe(400);

    const silYanit = await ogrenciTekilRota.DELETE(
      new Request(`http://localhost/api/ogrenciler/${olusturulan.id}`, { method: "DELETE" }),
      baglam(olusturulan.id),
    );
    expect(silYanit.status).toBe(200);

    const silinenOku = await ogrenciTekilRota.GET(
      new Request(`http://localhost/api/ogrenciler/${olusturulan.id}`),
      baglam(olusturulan.id),
    );
    expect(silinenOku.status).toBe(404);
  });

  it("değerlendirilmiş planı olan öğrenciyi silmeyi reddeder", async () => {
    const ogrenci2 = await veritabani.ogrenci.findUniqueOrThrow({ where: { takmaAd: "ornek-ogrenci-2" } });
    const silYanit = await ogrenciTekilRota.DELETE(
      new Request(`http://localhost/api/ogrenciler/${ogrenci2.id}`, { method: "DELETE" }),
      baglam(ogrenci2.id),
    );
    expect(silYanit.status).toBe(409);
  });
});

describe("Ders durumu (FR-03)", () => {
  it("üç geçilen dersi ve plandaki iki dersi ayrı listelerde döner (AC-11)", async () => {
    const { id } = await veritabani.ogrenci.findUniqueOrThrow({ where: { takmaAd: "ornek-ogrenci-2" } });
    const yanit = await ogrenciTekilRota.GET(new Request(`http://localhost/api/ogrenciler/${id}`), baglam(id));
    expect(yanit.status).toBe(200);
    const { kayitlar, planlar } = await yanit.json();

    const gecilenler = kayitlar.filter((k: { durum: string }) => k.durum === "GECTI");
    expect(gecilenler.map((k: { ders: { kod: string } }) => k.ders.kod).sort()).toEqual(["ORN101", "ORN102", "ORN103"]);
    expect(planlar).toHaveLength(1);
    expect(planlar[0].dersler.map((d: { ders: { kod: string } }) => d.ders.kod).sort()).toEqual(["ORN201", "ORN203"]);
  });
});

describe("Ders API (FR-02, AC-10)", () => {
  it("danışman ders ekler, okur, günceller ve siler; öğrenci yalnızca okuyabilir", async () => {
    const orn101 = await veritabani.ders.findUniqueOrThrow({ where: { kod: "ORN101" } });
    const orn102 = await veritabani.ders.findUniqueOrThrow({ where: { kod: "ORN102" } });

    const ogrenciEkle = await derslerRota.POST(
      jsonIstek("http://localhost/api/dersler", "POST", { kod: "ORN401", ad: "Derleyici", akts: 5 }, "ogrenci"),
    );
    expect(ogrenciEkle.status).toBe(403);

    const ekleYanit = await derslerRota.POST(
      jsonIstek(
        "http://localhost/api/dersler",
        "POST",
        { kod: "ORN401", ad: "Derleyici Tasarımı", akts: 5, onKosulIds: [orn101.id] },
        "danisman",
      ),
    );
    expect(ekleYanit.status).toBe(201);
    const ders = await ekleYanit.json();
    expect(ders.onKosullar.map((o: { kod: string }) => o.kod)).toEqual(["ORN101"]);

    const ogrenciOku = await dersTekilRota.GET(
      new Request(`http://localhost/api/dersler/${ders.id}`, { headers: { "x-rol": "ogrenci" } }),
      baglam(ders.id),
    );
    expect(ogrenciOku.status).toBe(200);

    const ogrenciGuncelle = await dersTekilRota.PATCH(
      jsonIstek(`http://localhost/api/dersler/${ders.id}`, "PATCH", { akts: 6 }, "ogrenci"),
      baglam(ders.id),
    );
    expect(ogrenciGuncelle.status).toBe(403);

    const kendiOnKosulu = await dersTekilRota.PATCH(
      jsonIstek(`http://localhost/api/dersler/${ders.id}`, "PATCH", { onKosulIds: [ders.id] }, "danisman"),
      baglam(ders.id),
    );
    expect(kendiOnKosulu.status).toBe(400);

    const guncelleYanit = await dersTekilRota.PATCH(
      jsonIstek(
        `http://localhost/api/dersler/${ders.id}`,
        "PATCH",
        { ad: "Derleyici ve Dil İşleme", akts: 6, onKosulIds: [orn102.id] },
        "danisman",
      ),
      baglam(ders.id),
    );
    expect(guncelleYanit.status).toBe(200);
    const guncel = await guncelleYanit.json();
    expect(guncel.akts).toBe(6);
    expect(guncel.onKosullar.map((o: { kod: string }) => o.kod)).toEqual(["ORN102"]);

    const ogrenciSil = await dersTekilRota.DELETE(
      jsonIstek(`http://localhost/api/dersler/${ders.id}`, "DELETE", undefined, "ogrenci"),
      baglam(ders.id),
    );
    expect(ogrenciSil.status).toBe(403);

    const silYanit = await dersTekilRota.DELETE(
      jsonIstek(`http://localhost/api/dersler/${ders.id}`, "DELETE", undefined, "danisman"),
      baglam(ders.id),
    );
    expect(silYanit.status).toBe(200);
  });

  it("planda veya kayıtta kullanılan dersi silmeyi reddeder", async () => {
    const orn201 = await veritabani.ders.findUniqueOrThrow({ where: { kod: "ORN201" } });
    const silYanit = await dersTekilRota.DELETE(
      jsonIstek(`http://localhost/api/dersler/${orn201.id}`, "DELETE", undefined, "danisman"),
      baglam(orn201.id),
    );
    expect(silYanit.status).toBe(409);
  });
});

describe("Dönem API (FR-02)", () => {
  it("danışman dönem ekler, okur, günceller ve siler; öğrenci yalnızca okuyabilir", async () => {
    const ogrenciEkle = await donemlerRota.POST(
      jsonIstek("http://localhost/api/donemler", "POST", { yil: 2027, ad: "GUZ", maxAkts: 30 }, "ogrenci"),
    );
    expect(ogrenciEkle.status).toBe(403);

    const ekleYanit = await donemlerRota.POST(
      jsonIstek("http://localhost/api/donemler", "POST", { yil: 2027, ad: "GUZ", maxAkts: 30 }, "danisman"),
    );
    expect(ekleYanit.status).toBe(201);
    const donem = await ekleYanit.json();

    const okuYanit = await donemTekilRota.GET(
      new Request(`http://localhost/api/donemler/${donem.id}`, { headers: { "x-rol": "ogrenci" } }),
      baglam(donem.id),
    );
    expect(okuYanit.status).toBe(200);

    const guncelleYanit = await donemTekilRota.PATCH(
      jsonIstek(`http://localhost/api/donemler/${donem.id}`, "PATCH", { maxAkts: 32 }, "danisman"),
      baglam(donem.id),
    );
    expect(guncelleYanit.status).toBe(200);
    expect((await guncelleYanit.json()).maxAkts).toBe(32);

    const silYanit = await donemTekilRota.DELETE(
      jsonIstek(`http://localhost/api/donemler/${donem.id}`, "DELETE", undefined, "danisman"),
      baglam(donem.id),
    );
    expect(silYanit.status).toBe(200);
  });
});

describe("Dönem Planı API (FR-04)", () => {
  it("plan oluşturur, okur, kural motoruyla günceller, incelemeye gönderir ve siler (AC-01, AC-02, AC-03, AC-15)", async () => {
    const ogrenci1 = await veritabani.ogrenci.findUniqueOrThrow({ where: { takmaAd: "ornek-ogrenci-1" } });
    const guz2026 = await veritabani.donem.findUniqueOrThrow({ where: { yil_ad: { yil: 2026, ad: "GUZ" } } });
    const dersId = async (kod: string) => (await veritabani.ders.findUniqueOrThrow({ where: { kod } })).id;

    const olusturYanit = await planlarRota.POST(
      jsonIstek("http://localhost/api/planlar", "POST", {
        ogrenciId: ogrenci1.id,
        donemId: guz2026.id,
        dersIds: [await dersId("ORN201"), await dersId("ORN203")],
      }),
    );
    expect(olusturYanit.status).toBe(201);
    const plan = await olusturYanit.json();
    expect(plan.durum).toBe("TASLAK");
    expect(plan.dersler.map((d: { kod: string }) => d.kod)).toEqual(["ORN201", "ORN203"]);
    expect(plan.toplamAkts).toBe(11);
    expect(plan.ihlaller).toEqual([]);

    const okuYanit = await planTekilRota.GET(
      new Request(`http://localhost/api/planlar/${plan.id}`),
      baglam(plan.id),
    );
    expect(okuYanit.status).toBe(200);
    expect((await okuYanit.json()).dersler.map((d: { kod: string }) => d.kod)).toEqual(["ORN201", "ORN203"]);

    // AC-02: Ön koşulu eksik ORN202 eklenince K-01 ihlali döner
    const onKosulYanit = await planTekilRota.PATCH(
      jsonIstek(`http://localhost/api/planlar/${plan.id}`, "PATCH", { dersIds: [await dersId("ORN202")] }),
      baglam(plan.id),
    );
    expect(onKosulYanit.status).toBe(200);
    const onKosulPlan = await onKosulYanit.json();
    expect(onKosulPlan.ihlaller.map((i: { kuralNo: string }) => i.kuralNo)).toEqual(["K-01"]);

    // AC-03: 32 AKTS eklenince K-02 ihlali döner
    const aktsKodlari = ["ORN103", "ORN201", "ORN203", "ORN204", "ORN205", "ORN206"];
    const aktsYanit = await planTekilRota.PATCH(
      jsonIstek(`http://localhost/api/planlar/${plan.id}`, "PATCH", {
        dersIds: await Promise.all(aktsKodlari.map(dersId)),
      }),
      baglam(plan.id),
    );
    expect(aktsYanit.status).toBe(200);
    const aktsPlan = await aktsYanit.json();
    expect(aktsPlan.toplamAkts).toBe(32);
    expect(aktsPlan.ihlaller.map((i: { kuralNo: string }) => i.kuralNo)).toEqual(["K-02"]);

    // AC-15: Öğrenci doğrudan onaylayamaz
    const ogrenciOnay = await planTekilRota.PATCH(
      jsonIstek(`http://localhost/api/planlar/${plan.id}`, "PATCH", { durum: "ONAYLANDI" }, "ogrenci"),
      baglam(plan.id),
    );
    expect(ogrenciOnay.status).toBe(403);

    // İncelemeye gönder
    const gonderYanit = await planTekilRota.PATCH(
      jsonIstek(`http://localhost/api/planlar/${plan.id}`, "PATCH", {
        dersIds: [await dersId("ORN201"), await dersId("ORN203")],
        durum: "INCELEMEDE",
      }),
      baglam(plan.id),
    );
    expect(gonderYanit.status).toBe(200);
    expect((await gonderYanit.json()).durum).toBe("INCELEMEDE");

    // AC-17: Onaylı planın dersleri değişince durum İncelemede olur
    await veritabani.donemPlani.update({ where: { id: plan.id }, data: { durum: "ONAYLANDI" } });
    const onaySonrasi = await planTekilRota.PATCH(
      jsonIstek(`http://localhost/api/planlar/${plan.id}`, "PATCH", { dersIds: [await dersId("ORN201")] }),
      baglam(plan.id),
    );
    expect(onaySonrasi.status).toBe(200);
    expect((await onaySonrasi.json()).durum).toBe("INCELEMEDE");

    // Değerlendirilmemiş plan silinir
    const silYanit = await planTekilRota.DELETE(
      new Request(`http://localhost/api/planlar/${plan.id}`, { method: "DELETE" }),
      baglam(plan.id),
    );
    expect(silYanit.status).toBe(200);
  });

  it("değerlendirilmiş planı silmeyi reddeder", async () => {
    const plan2 = await veritabani.donemPlani.findFirstOrThrow({
      where: { ogrenci: { takmaAd: "ornek-ogrenci-2" } },
    });
    const silYanit = await planTekilRota.DELETE(
      new Request(`http://localhost/api/planlar/${plan2.id}`, { method: "DELETE" }),
      baglam(plan2.id),
    );
    expect(silYanit.status).toBe(409);
  });
});

