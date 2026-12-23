import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ornekVeriYukle } from "../prisma/ornek-veri";
import { istemciOlustur } from "../src/lib/veritabani";

const klasor = mkdtempSync(path.join(tmpdir(), "ders-planlama-"));
const url = `file:${path.join(klasor, "test.db")}`;
let vt: ReturnType<typeof istemciOlustur>;

beforeAll(async () => {
  // Boş veri tabanını, kurulumda kullanılan migration dosyalarıyla kurar.
  const prisma = createRequire(import.meta.url).resolve("prisma/build/index.js");
  execFileSync(process.execPath, [prisma, "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  });
  vt = istemciOlustur(url);
  expect(await ornekVeriYukle(vt)).toBe(true);
});

afterAll(async () => {
  await vt?.$disconnect();
  rmSync(klasor, { recursive: true, force: true });
});

const dersId = async (kod: string) => (await vt.ders.findUniqueOrThrow({ where: { kod } })).id;
const ornekPlan = () => vt.donemPlani.findFirstOrThrow({ where: { ogrenci: { takmaAd: "ornek-ogrenci-2" } } });

describe("örnek veri", () => {
  it("ikinci kez çalışınca kayıtları çoğaltmaz", async () => {
    expect(await ornekVeriYukle(vt)).toBe(false);
    expect(await vt.ders.count()).toBe(12);
    expect(await vt.ogrenci.count()).toBe(2);
  });

  it("örnek kurallar belgesindeki öğrenciyi içerir", async () => {
    const kayitlar = await vt.dersKaydi.findMany({
      where: { ogrenci: { takmaAd: "ornek-ogrenci-1" } },
      include: { ders: true },
    });
    const kodlar = (durum: string) =>
      kayitlar.filter((k) => k.durum === durum).map((k) => k.ders.kod).sort();
    expect(kodlar("GECTI")).toEqual(["ORN101", "ORN102", "ORN104"]);
    expect(kodlar("KALDI")).toEqual(["ORN103"]);
  });
});

describe("ilişkiler", () => {
  it("bir dersin birden çok ön koşulu okunur", async () => {
    const ders = await vt.ders.findUniqueOrThrow({
      where: { kod: "ORN202" },
      include: { onKosullari: { include: { onKosulDers: true } } },
    });
    expect(ders.onKosullari.map((o) => o.onKosulDers.kod).sort()).toEqual(["ORN102", "ORN103"]);
  });

  it("plan; dönemi, dersleri, değerlendirmesi ve AI önerisiyle okunur", async () => {
    const { id } = await ornekPlan();
    const plan = await vt.donemPlani.findUniqueOrThrow({
      where: { id },
      include: {
        donem: true,
        dersler: { include: { ders: true } },
        degerlendirmeler: { include: { danisman: true } },
        oneriler: { include: { uyarilar: true, dersler: { include: { ihlaller: true } } } },
      },
    });
    expect(plan.donem.maxAkts).toBe(30);
    expect(plan.dersler.map((d) => d.ders.kod).sort()).toEqual(["ORN201", "ORN203"]);
    expect(plan.degerlendirmeler[0].danisman.takmaAd).toBe("ornek-danisman-1");
    expect(plan.oneriler[0].uyarilar).toHaveLength(1);
    const katalogDisi = plan.oneriler[0].dersler.find((d) => d.dersId === null);
    expect(katalogDisi?.onerilenKod).toBe("ORN999");
    expect(katalogDisi?.ihlaller.map((i) => i.kuralNo)).toEqual(["K-04"]);
  });

  it("planda kullanılan ders silinemez", async () => {
    await expect(vt.ders.delete({ where: { kod: "ORN201" } })).rejects.toThrow();
  });

  it("olmayan derse kayıt açılamaz", async () => {
    const { id: planId } = await ornekPlan();
    await expect(vt.donemPlaniDetay.create({ data: { planId, dersId: 9999 } })).rejects.toThrow();
  });

  it("değerlendirilmiş plan silinemez, değerlendirilmemiş plan dersleriyle silinir", async () => {
    const { id, donemId, ogrenciId } = await ornekPlan();
    await expect(vt.donemPlani.delete({ where: { id } })).rejects.toThrow();
    await expect(vt.ogrenci.delete({ where: { id: ogrenciId } })).rejects.toThrow();

    const ogrenci = await vt.ogrenci.findUniqueOrThrow({ where: { takmaAd: "ornek-ogrenci-1" } });
    const plan = await vt.donemPlani.create({
      data: { ogrenciId: ogrenci.id, donemId, dersler: { create: { dersId: await dersId("ORN201") } } },
    });
    expect(plan.durum).toBe("TASLAK");
    await vt.donemPlani.delete({ where: { id: plan.id } });
    expect(await vt.donemPlaniDetay.count({ where: { planId: plan.id } })).toBe(0);
  });
});

// Bu testler, yeni bir migration CHECK kısıtlarını düşürürse kalır.
describe("bütünlük kısıtları", () => {
  it("aynı ders bir plana iki kez eklenemez", async () => {
    const { id: planId } = await ornekPlan();
    await expect(
      vt.donemPlaniDetay.create({ data: { planId, dersId: await dersId("ORN201") } }),
    ).rejects.toThrow();
  });

  it("ders kendisinin ön koşulu olamaz", async () => {
    const id = await dersId("ORN101");
    await expect(vt.onKosul.create({ data: { dersId: id, onKosulDersId: id } })).rejects.toThrow(/CHECK/);
  });

  it.each([null, "   ", "a".repeat(501)])("düzeltme isteği geçersiz yorumla kaydedilemez", async (yorum) => {
    const { id: planId } = await ornekPlan();
    const danisman = await vt.danisman.findFirstOrThrow();
    await expect(
      vt.danismanDegerlendirmesi.create({
        data: { planId, danismanId: danisman.id, karar: "DUZELTME_ISTENDI", yorum },
      }),
    ).rejects.toThrow(/CHECK/);
  });

  it("AI önerisinin kararı, tarihi ve seçilen dersi tutarlı olmalıdır", async () => {
    const uygun = await vt.aiOneriDersi.findFirstOrThrow({ where: { onerilenKod: "ORN206" } });
    const katalogDisi = await vt.aiOneriDersi.findFirstOrThrow({ where: { onerilenKod: "ORN999" } });
    const kararTarihi = new Date();
    const guncelle = (id: number, data: Parameters<typeof vt.aiOneriDersi.update>[0]["data"]) =>
      vt.aiOneriDersi.update({ where: { id }, data });

    await expect(guncelle(uygun.id, { karar: "KABUL" })).rejects.toThrow(/CHECK/);
    await expect(guncelle(uygun.id, { karar: "DUZENLENDI", kararTarihi })).rejects.toThrow(/CHECK/);
    await expect(guncelle(katalogDisi.id, { karar: "KABUL", kararTarihi })).rejects.toThrow(/CHECK/);
    const sonuc = await guncelle(uygun.id, {
      karar: "DUZENLENDI",
      kararTarihi,
      secilenDersId: await dersId("ORN207"),
    });
    expect(sonuc.karar).toBe("DUZENLENDI");
  });

  it.each([
    `INSERT INTO "Ogrenci" ("takmaAd", "hedef", "seviye") VALUES ('x', ' ', 1)`,
    `INSERT INTO "Ogrenci" ("takmaAd", "hedef", "seviye") VALUES ('x', 'hedef', 0)`,
    `INSERT INTO "Ders" ("kod", "ad", "akts") VALUES ('X', 'X', 0)`,
    `INSERT INTO "Donem" ("yil", "ad", "maxAkts") VALUES (2030, 'KIS', 30)`,
    `INSERT INTO "Donem" ("yil", "ad", "maxAkts") VALUES (2030, 'GUZ', 0)`,
    `UPDATE "DonemPlani" SET "durum" = 'BASKA'`,
    `UPDATE "DersKaydi" SET "durum" = 'BASKA'`,
    `UPDATE "DanismanDegerlendirmesi" SET "karar" = 'BASKA'`,
    `UPDATE "AiOneriDersi" SET "karar" = 'BASKA', "kararTarihi" = 0, "secilenDersId" = NULL`,
    `UPDATE "AiOneriDersi" SET "hedefDayanagi" = 0, "tamamlananDerslerDayanagi" = 0`,
    `UPDATE "AiOneriIhlali" SET "kuralNo" = 'K-99'`,
  ])("geçersiz değer reddedilir: %s", async (sql) => {
    await expect(vt.$executeRawUnsafe(sql)).rejects.toThrow(/CHECK/);
  });
});
