import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { kayitliPlaniDenetle } from "@/lib/kurallar/plan-denetimi";
import { istemciOlustur } from "@/lib/veritabani";
import { ornekVeriYukle } from "../prisma/ornek-veri";

const klasor = mkdtempSync(path.join(tmpdir(), "ders-planlama-"));
const url = `file:${path.join(klasor, "test.db")}`;
let vt: ReturnType<typeof istemciOlustur>;

beforeAll(async () => {
  const prisma = createRequire(import.meta.url).resolve("prisma/build/index.js");
  execFileSync(process.execPath, [prisma, "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  });
  vt = istemciOlustur(url);
  await ornekVeriYukle(vt);
});

afterAll(async () => {
  await vt?.$disconnect();
  rmSync(klasor, { recursive: true, force: true });
});

async function planKur(kodlar: string[]) {
  const ogrenci = { takmaAd: "ornek-ogrenci-1" };
  await vt.donemPlani.deleteMany({ where: { ogrenci } });
  const { id } = await vt.donemPlani.create({
    data: {
      ogrenci: { connect: ogrenci },
      donem: { connect: { yil_ad: { yil: 2026, ad: "GUZ" } } },
      dersler: { create: kodlar.map((kod) => ({ ders: { connect: { kod } } })) },
    },
  });
  return id;
}

it("kurallara uyan kayıtlı planda ihlal bulmaz", async () => {
  expect(await kayitliPlaniDenetle(vt, await planKur(["ORN201", "ORN203"]))).toEqual([]);
});

it("kayıtlı plandaki eksik ön koşulu bulur (AC-02)", async () => {
  const ihlaller = await kayitliPlaniDenetle(vt, await planKur(["ORN202"]));
  expect(ihlaller?.map((i) => i.mesaj)).toEqual(["ORN202 için önce ORN103 dersini geçmelisiniz."]);
});

it("kayıtlı plandaki AKTS aşımını bulur (AC-03)", async () => {
  const id = await planKur(["ORN103", "ORN201", "ORN203", "ORN204", "ORN205", "ORN206"]);
  const ihlaller = await kayitliPlaniDenetle(vt, id);
  expect(ihlaller?.map((i) => i.mesaj)).toEqual(["Plan 32 AKTS; bu dönemin sınırı 30 AKTS."]);
});

it("başka öğrencinin geçtiği dersi saymaz", async () => {
  // ORN103'ü yalnızca ornek-ogrenci-2 geçti.
  const ihlaller = await kayitliPlaniDenetle(vt, await planKur(["ORN202"]));
  expect(ihlaller?.map((i) => i.kuralNo)).toEqual(["K-01"]);
});

it("plan yoksa null döner", async () => {
  expect(await kayitliPlaniDenetle(vt, 999_999)).toBeNull();
});
