import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const testOrtam = await vi.hoisted(async () => {
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const p = await import("node:path");
  const klasor = mkdtempSync(p.join(tmpdir(), "ders-planlama-guvenlik-"));
  const url = `file:${p.join(klasor, "test.db")}`;
  process.env.DATABASE_URL = url;
  return { klasor, url };
});

import * as derslerRota from "@/app/api/dersler/route";
import * as donemlerRota from "@/app/api/donemler/route";
import * as degerlendirmeRota from "@/app/api/planlar/[id]/degerlendirmeler/route";
import * as onerilerRota from "@/app/api/planlar/[id]/oneriler/route";
import { veritabani } from "@/lib/veritabani";
import { ornekVeriYukle } from "../prisma/ornek-veri";

const baglam = (id: number) => ({ params: Promise.resolve({ id: String(id) }) });
const istek = (metot: string, govde?: unknown, rol?: string) =>
  new Request("http://localhost", {
    method: metot,
    headers: {
      ...(govde !== undefined ? { "content-type": "application/json" } : {}),
      ...(rol ? { "x-rol": rol } : {}),
    },
    ...(govde !== undefined ? { body: JSON.stringify(govde) } : {}),
  });

let planId: number;
let danismanId: number;

beforeAll(async () => {
  const prisma = createRequire(import.meta.url).resolve("prisma/build/index.js");
  execFileSync(process.execPath, [prisma, "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: testOrtam.url },
    stdio: "pipe",
  });
  await ornekVeriYukle(veritabani);
  planId = (await veritabani.donemPlani.findFirstOrThrow()).id;
  danismanId = (await veritabani.danisman.findFirstOrThrow()).id;
});

afterAll(async () => {
  await veritabani.$disconnect();
  rmSync(testOrtam.klasor, { recursive: true, force: true });
});

describe("P3-20 Güvenlik ve gizlilik kontrolü (#27)", () => {
  it("rol erişimi tüm kritik uç noktalarda sunucuda zorlanır (AC-10, AC-15)", async () => {
    // Öğrenci ve rolsüz istek ders/dönem ekleyemez
    expect((await derslerRota.POST(istek("POST", { kod: "ORN901", ad: "Test", akts: 4 }, "ogrenci"))).status).toBe(403);
    expect((await derslerRota.POST(istek("POST", { kod: "ORN901", ad: "Test", akts: 4 }))).status).toBe(403);
    expect((await donemlerRota.POST(istek("POST", { yil: 2028, ad: "GUZ", maxAkts: 30 }, "ogrenci"))).status).toBe(403);

    // Öğrenci ve rolsüz istek danışman değerlendirmesi yapamaz
    expect(
      (await degerlendirmeRota.POST(istek("POST", { danismanId, karar: "ONAYLANDI" }, "ogrenci"), baglam(planId))).status,
    ).toBe(403);
    expect(
      (await degerlendirmeRota.POST(istek("POST", { danismanId, karar: "ONAYLANDI" }), baglam(planId))).status,
    ).toBe(403);

    // Danışman öğrenci adına AI önerisi isteyemez
    expect((await onerilerRota.POST(istek("POST", undefined, "danisman"), baglam(planId))).status).toBe(403);
  });

  it("örnek veri sentetiktir; e-posta veya 9-11 haneli öğrenci/TC numarası içermez (NFR-03)", async () => {
    const ogrenciler = await veritabani.ogrenci.findMany();
    const danismanlar = await veritabani.danisman.findMany();
    const metin = JSON.stringify({ ogrenciler, danismanlar });

    expect(ogrenciler.every((o) => o.takmaAd.startsWith("ornek-ogrenci-"))).toBe(true);
    expect(danismanlar.every((d) => d.takmaAd.startsWith("ornek-danisman-"))).toBe(true);
    expect(metin).not.toMatch(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    expect(metin).not.toMatch(/\b\d{9,11}\b/);
  });

  it("istemci bileşenleri sunucu sırrı veya Prisma istemcisi içermez (NFR-02)", () => {
    const bilesenKlasoru = path.join(process.cwd(), "src", "components");
    const dosyalar = readdirSync(bilesenKlasoru).filter((f) => f.endsWith(".tsx"));
    expect(dosyalar.length).toBeGreaterThanOrEqual(4);

    for (const dosya of dosyalar) {
      const icerik = readFileSync(path.join(bilesenKlasoru, dosya), "utf8");
      expect(icerik, dosya).not.toMatch(/GEMINI_API_KEY|NEXT_PUBLIC_[A-Z0-9_]*(KEY|SECRET|TOKEN)|@prisma|lib\/veritabani/);
    }
  });
});

