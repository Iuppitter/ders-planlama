import { describe, expect, it } from "vitest";
import { planiDenetle, type DersGecmisi, type PlanDersi } from "@/lib/kurallar/motor";
import testVerisi from "./veriler/kural-test-verisi.json";

type DersSaati = { dersKodu: string; gun: string; baslangic: string; bitis: string };

const katalogHaritasi = new Map<string, PlanDersi>(
  testVerisi.katalog.map((d) => [d.kod, { kod: d.kod, akts: d.akts, onKosullar: d.onKosullar }]),
);

const donem = {
  yil: testVerisi.varsayilanDonem.yil,
  ad: testVerisi.varsayilanDonem.ad as "GUZ" | "BAHAR",
  maxAkts: testVerisi.varsayilanDonem.maxAkts,
};

const gecmis: DersGecmisi[] = testVerisi.ornekOgrenci.gecmis.map((k) => ({
  dersKodu: k.dersKodu,
  durum: k.durum as "DEVAM" | "GECTI" | "KALDI",
  donem: { yil: k.donem.yil, ad: k.donem.ad as "GUZ" | "BAHAR" },
}));

function dakikayaCevir(saat: string): number {
  const [s, d] = saat.split(":").map(Number);
  return s * 60 + d;
}

function saatlerCakisirMi(saatler: DersSaati[]): boolean {
  for (let i = 0; i < saatler.length; i++) {
    for (let j = i + 1; j < saatler.length; j++) {
      const a = saatler[i];
      const b = saatler[j];
      if (a.gun !== b.gun) continue;
      if (dakikayaCevir(a.baslangic) < dakikayaCevir(b.bitis) && dakikayaCevir(b.baslangic) < dakikayaCevir(a.bitis)) {
        return true;
      }
    }
  }
  return false;
}

describe("P3-03.1 sentetik kural test veri seti", () => {
  it("her kural (K-01..K-05) için en az bir geçen ve bir kalan sentetik örnek içerir", () => {
    expect(testVerisi.sentetik).toBe(true);
    for (const kuralNo of ["K-01", "K-02", "K-03", "K-04", "K-05"]) {
      const vakalar = testVerisi.vakalar.filter((v) => v.kuralNo === kuralNo);
      expect(vakalar.some((v) => v.beklenen === "GECER"), `${kuralNo} için geçen örnek eksik`).toBe(true);
      expect(vakalar.some((v) => v.beklenen === "KALIR"), `${kuralNo} için kalan örnek eksik`).toBe(true);
    }
  });

  it("gerçek kişisel veri (e-posta vb.) içermez", () => {
    const hamMetin = JSON.stringify(testVerisi);
    expect(hamMetin).not.toMatch(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  });

  const motorVakalari = testVerisi.vakalar.filter((v) => ["K-01", "K-02", "K-03"].includes(v.kuralNo));

  it.each(motorVakalari)("$id ($kuralNo - $beklenen) kural motoruyla uyumludur", (vaka) => {
    const dersler = (vaka.planDersKodlari ?? []).map((kod) => {
      const ders = katalogHaritasi.get(kod);
      expect(ders, `${kod} katalogda bulunamadı`).toBeDefined();
      return ders!;
    });

    const ihlaller = planiDenetle({ donem, dersler, gecmis });

    if (vaka.beklenen === "GECER") {
      expect(ihlaller).toEqual([]);
    } else {
      expect(ihlaller.map((i) => i.kuralNo)).toEqual(vaka.beklenenIhlalKurallari);
      for (const parca of vaka.beklenenMesajParcalari ?? []) {
        expect(ihlaller.some((i) => i.mesaj.includes(parca))).toBe(true);
      }
    }
  });

  const katalogVakalari = testVerisi.vakalar.filter((v) => v.kuralNo === "K-04");

  it.each(katalogVakalari)("$id (K-04 - $beklenen) katalog kontrolüyle uyumludur", (vaka) => {
    const katalogDisi = (vaka.planDersKodlari ?? []).filter((kod) => !katalogHaritasi.has(kod));
    if (vaka.beklenen === "GECER") {
      expect(katalogDisi).toEqual([]);
    } else {
      expect(katalogDisi.length).toBeGreaterThan(0);
    }
  });

  const saatVakalari = testVerisi.vakalar.filter((v) => v.kuralNo === "K-05");

  it.each(saatVakalari)("$id (K-05 - $beklenen) saat çakışma tanımıyla uyumludur", (vaka) => {
    const cakisiyor = saatlerCakisirMi(vaka.dersSaatleri ?? []);
    expect(cakisiyor).toBe(vaka.beklenen === "KALIR");
  });
});
