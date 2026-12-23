import { describe, expect, it } from "vitest";
import { planiDenetle, type DersGecmisi, type PlanDersi } from "@/lib/kurallar/motor";

// Dersler ve öğrenci docs/analiz/03-ornek-kurallar.md belgesindeki örneklerdir.
const katalog: Record<string, PlanDersi> = Object.fromEntries(
  (
    [
      ["ORN102", 6, ["ORN101"]],
      ["ORN103", 5, []],
      ["ORN201", 6, ["ORN102"]],
      ["ORN202", 6, ["ORN102", "ORN103"]],
      ["ORN203", 5, ["ORN101"]],
      ["ORN204", 6, ["ORN102"]],
      ["ORN205", 5, ["ORN104"]],
      ["ORN206", 5, ["ORN102"]],
      ["ORN207", 3, []],
      ["ORN301", 6, ["ORN202", "ORN205"]],
    ] as const
  ).map(([kod, akts, onKosullar]) => [kod, { kod, akts, onKosullar: [...onKosullar] }]),
);

const guz2025 = { yil: 2025, ad: "GUZ" } as const;
const bahar2025 = { yil: 2025, ad: "BAHAR" } as const;
const guz2026 = { yil: 2026, ad: "GUZ", maxAkts: 30 } as const;

const ornekGecmis: DersGecmisi[] = [
  { dersKodu: "ORN101", durum: "GECTI", donem: guz2025 },
  { dersKodu: "ORN104", durum: "GECTI", donem: guz2025 },
  { dersKodu: "ORN102", durum: "GECTI", donem: bahar2025 },
  { dersKodu: "ORN103", durum: "KALDI", donem: bahar2025 },
];

const denetle = (kodlar: string[], gecmis = ornekGecmis, donem: Parameters<typeof planiDenetle>[0]["donem"] = guz2026) =>
  planiDenetle({ donem, dersler: kodlar.map((kod) => katalog[kod]), gecmis });

describe("K-01 ön koşul", () => {
  it("ön koşulu geçilmiş dersi kabul eder", () => {
    expect(denetle(["ORN201"])).toEqual([]);
  });

  it("ön koşulundan kalınan dersi eksik dersin koduyla bildirir (AC-02)", () => {
    expect(denetle(["ORN202"])).toEqual([
      { kuralNo: "K-01", dersKodlari: ["ORN202"], mesaj: "ORN202 için önce ORN103 dersini geçmelisiniz." },
    ]);
  });

  it("ön koşul aynı plandaysa yeterli saymaz", () => {
    expect(denetle(["ORN103", "ORN202"]).map((i) => i.kuralNo)).toEqual(["K-01"]);
  });

  it("eksik ön koşulların hepsini tek mesajda yazar", () => {
    expect(denetle(["ORN301"])).toEqual([
      { kuralNo: "K-01", dersKodlari: ["ORN301"], mesaj: "ORN301 için önce ORN202 ve ORN205 derslerini geçmelisiniz." },
    ]);
  });

  it("hâlâ devam eden ön koşulu yeterli saymaz", () => {
    const gecmis: DersGecmisi[] = [{ dersKodu: "ORN102", durum: "DEVAM", donem: bahar2025 }];
    expect(denetle(["ORN201"], gecmis).map((i) => i.kuralNo)).toEqual(["K-01"]);
  });

  it("plan döneminde veya sonrasında geçilen ön koşulu yeterli saymaz", () => {
    const plan2025Bahar = { ...bahar2025, maxAkts: 30 };
    expect(denetle(["ORN201"], ornekGecmis, plan2025Bahar).map((i) => i.kuralNo)).toEqual(["K-01"]);
    const sonra: DersGecmisi[] = [{ dersKodu: "ORN102", durum: "GECTI", donem: { yil: 2026, ad: "BAHAR" } }];
    expect(denetle(["ORN201"], sonra).map((i) => i.kuralNo)).toEqual(["K-01"]);
  });

  it("aynı akademik yılın güz döneminde geçilen ön koşulu bahar planında kabul eder", () => {
    expect(denetle(["ORN203"], ornekGecmis, { ...bahar2025, maxAkts: 30 })).toEqual([]);
  });

  it("önce kalınıp sonra geçilen ön koşulu kabul eder", () => {
    const gecmis: DersGecmisi[] = [
      { dersKodu: "ORN102", durum: "GECTI", donem: bahar2025 },
      { dersKodu: "ORN102", durum: "KALDI", donem: guz2025 },
    ];
    expect(denetle(["ORN201"], gecmis)).toEqual([]);
  });
});

describe("K-02 en fazla AKTS", () => {
  const yirmiYedi = ["ORN103", "ORN201", "ORN203", "ORN204", "ORN205"];

  it("sınırın altındaki ve tam sınırdaki planı kabul eder", () => {
    expect(denetle(yirmiYedi)).toEqual([]);
    expect(denetle([...yirmiYedi, "ORN207"])).toEqual([]);
  });

  it("sınırı aşan planı toplam ve sınırla bildirir (AC-03)", () => {
    expect(denetle([...yirmiYedi, "ORN206"])).toEqual([
      {
        kuralNo: "K-02",
        dersKodlari: ["ORN103", "ORN201", "ORN203", "ORN204", "ORN205", "ORN206"],
        mesaj: "Plan 32 AKTS; bu dönemin sınırı 30 AKTS.",
      },
    ]);
  });

  it("sınırı plan döneminden okur", () => {
    expect(denetle(yirmiYedi, ornekGecmis, { ...guz2026, maxAkts: 26 }).map((i) => i.kuralNo)).toEqual(["K-02"]);
  });
});

describe("K-03 ders tekrarı (AC-12)", () => {
  it("kalınan dersin yeniden alınmasını kabul eder", () => {
    expect(denetle(["ORN103"])).toEqual([]);
  });

  it("geçilmiş dersi bildirir", () => {
    expect(denetle(["ORN102"])).toEqual([
      { kuralNo: "K-03", dersKodlari: ["ORN102"], mesaj: "ORN102 dersini zaten geçtiniz." },
    ]);
  });

  it("planda iki kez bulunan dersi bir kez bildirir", () => {
    expect(denetle(["ORN201", "ORN201"])).toEqual([
      { kuralNo: "K-03", dersKodlari: ["ORN201"], mesaj: "ORN201 planda birden çok kez var." },
    ]);
  });
});

describe("motorun davranışı", () => {
  it("boş planda ihlal bulmaz", () => {
    expect(denetle([])).toEqual([]);
  });

  it("bütün ihlalleri birlikte bildirir", () => {
    const kodlar = ["ORN102", "ORN202", "ORN201", "ORN203", "ORN204", "ORN206"];
    expect(denetle(kodlar).map((i) => i.kuralNo)).toEqual(["K-01", "K-02", "K-03"]);
  });

  it("derslerin ve geçmişin sırası sonucu değiştirmez", () => {
    const kodlar = ["ORN301", "ORN202", "ORN102", "ORN201", "ORN201"];
    const sonuc = denetle(kodlar);
    expect(sonuc.length).toBeGreaterThan(0);
    expect(denetle([...kodlar].reverse(), [...ornekGecmis].reverse())).toEqual(sonuc);
  });
});
