import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { createRequire } from "node:module";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const testOrtam = await vi.hoisted(async () => {
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const path = await import("node:path");
  const klasor = mkdtempSync(path.join(tmpdir(), "ders-planlama-servis-"));
  const url = `file:${path.join(klasor, "test.db")}`;
  process.env.DATABASE_URL = url;
  return { klasor, url };
});

import * as kararRota from "@/app/api/oneri-dersleri/[id]/route";
import * as planTekilRota from "@/app/api/planlar/[id]/route";
import * as onerilerRota from "@/app/api/planlar/[id]/oneriler/route";
import { veritabani } from "@/lib/veritabani";
import { ornekVeriYukle } from "../prisma/ornek-veri";
// Belgedeki örnek çıktıdan elle yazıldı; gerçek servisten kaydedilmedi. Testler Gemini'ye bağlanmaz.
import ornekYanit from "./veriler/ornek-gemini-yaniti.json";

const ANAHTAR = "test-anahtari";
const baglam = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) });
const oneriIste = (id: number | string = planId, rol = "ogrenci") =>
  onerilerRota.POST(new Request("http://localhost", { method: "POST", headers: { "x-rol": rol } }), baglam(id));
const gecmisOku = async () => (await onerilerRota.GET(new Request("http://localhost"), baglam(planId))).json();

const geminiFetch = vi.fn<typeof fetch>();
const jsonYanit = (govde: unknown, durum = 200) => new Response(JSON.stringify(govde), { status: durum });
/** Modelin yazdığı metni Gemini yanıt zarfına koyar. */
const modelYaziyor = (icerik: unknown) =>
  geminiFetch.mockImplementation(async () =>
    jsonYanit({
      candidates: [
        {
          content: { parts: [{ text: typeof icerik === "string" ? icerik : JSON.stringify(icerik) }] },
          finishReason: "STOP",
        },
      ],
    }),
  );
const gonderilenIstek = () => {
  const [url, ayar] = geminiFetch.mock.calls[0];
  return { url: String(url), basliklar: new Headers(ayar?.headers), govde: JSON.parse(String(ayar?.body)) };
};
const gonderilenGirdi = () => JSON.parse(gonderilenIstek().govde.contents[0].parts[0].text);

const dersIdleri = new Map<string, number>();
let ogrenciId: number;
let donemId: number;
let planId: number;

/** Planı baştan kurar. Öğrenci 1, ORN101, ORN102 ve ORN104'ü geçti; ORN103'ten kaldı. */
async function planKur(kodlar: string[]) {
  await veritabani.donemPlani.deleteMany({ where: { ogrenciId } });
  const dersler = { create: kodlar.map((kod) => ({ dersId: dersIdleri.get(kod)! })) };
  planId = (await veritabani.donemPlani.create({ data: { ogrenciId, donemId, dersler } })).id;
}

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

let hataKaydi: ReturnType<typeof vi.spyOn>;

beforeEach(async () => {
  vi.stubGlobal("fetch", geminiFetch);
  vi.stubEnv("GEMINI_API_KEY", ANAHTAR);
  vi.stubEnv("GEMINI_MODEL", "gemini-3.5-flash-lite");
  hataKaydi = vi.spyOn(console, "error").mockImplementation(() => {});
  geminiFetch.mockImplementation(async () => jsonYanit(ornekYanit));
  await planKur(["ORN203"]);
});

afterEach(() => {
  geminiFetch.mockReset();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

afterAll(async () => {
  await veritabani.$disconnect();
  rmSync(testOrtam.klasor, { recursive: true, force: true });
});

describe("AI öneri servisi (FR-06)", () => {
  it("gerekçeli öneriyi modelin sırasıyla döner ve geçmişe kaydeder (AC-04)", async () => {
    const yanit = await oneriIste();
    expect(yanit.status).toBe(201);
    const { oneri, mesaj } = await yanit.json();

    expect(mesaj).toBeNull();
    expect(oneri).toMatchObject({
      ozet: "Makine Öğrenmesi dersine giden iki eksik ön koşula öncelik verildi.",
      model: "gemini-3.5-flash-lite",
      istemSurumu: "1",
      uyarilar: ["Ders saatleri bilinmediği için çakışma denetlenmedi."],
      dersler: [
        {
          onerilenKod: "ORN205",
          ders: { kod: "ORN205", ad: "Olasılık ve İstatistik" },
          gerekce: "Yapay zekâ hedefiniz için temel olan Makine Öğrenmesi dersinin ön koşuludur.",
          dayanaklar: ["HEDEF"],
          karar: "BEKLIYOR",
        },
        { onerilenKod: "ORN103", dayanaklar: ["HEDEF", "TAMAMLANAN_DERSLER"], karar: "BEKLIYOR" },
      ],
    });
    expect(await gecmisOku()).toEqual([oneri]);
  });

  it("yalnızca izin verilen dört bilgi türünü gönderir", async () => {
    await oneriIste();
    expect(gonderilenGirdi()).toEqual({
      hedef: "Veri ve yapay zekâ alanında ilerlemek",
      tamamlananDersler: [
        { kod: "ORN101", ad: "Programlamaya Giriş" },
        { kod: "ORN102", ad: "Veri Yapıları" },
        { kod: "ORN104", ad: "Matematik I" },
      ],
      alinabilecekDersler: [
        { kod: "ORN103", ad: "Ayrık Matematik", akts: 5, onKosulOlduguDersler: ["Algoritma Analizi"] },
        { kod: "ORN201", ad: "Veri Tabanı Sistemleri", akts: 6, onKosulOlduguDersler: [] },
        { kod: "ORN204", ad: "İşletim Sistemleri", akts: 6, onKosulOlduguDersler: [] },
        { kod: "ORN205", ad: "Olasılık ve İstatistik", akts: 5, onKosulOlduguDersler: ["Makine Öğrenmesi"] },
        { kod: "ORN206", ad: "Yazılım Mühendisliği", akts: 5, onKosulOlduguDersler: [] },
        { kod: "ORN207", ad: "Teknik İletişim", akts: 3, onKosulOlduguDersler: [] },
      ],
      planKisitlari: { aktsSiniri: 30, kalanAkts: 25 },
    });
    expect(JSON.stringify(gonderilenIstek().govde)).not.toContain("ornek-ogrenci");
  });

  it("anahtarı adreste değil başlıkta, modeli ortam değişkeninden gönderir ve kaydı kapatır", async () => {
    vi.stubEnv("GEMINI_MODEL", "baska-model");
    const { oneri } = await (await oneriIste()).json();
    const { url, basliklar, govde } = gonderilenIstek();
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/baska-model:generateContent");
    expect(basliklar.get("x-goog-api-key")).toBe(ANAHTAR);
    expect(govde.store).toBe(false);
    expect(oneri.model).toBe("baska-model");
  });

  it("istenen şemada ders kodunu alınabilecek derslerle sınırlar", async () => {
    await planKur(["ORN103", "ORN201", "ORN203", "ORN204", "ORN205"]); // 27 AKTS, yalnızca ORN207 sığar
    await oneriIste();
    expect(gonderilenGirdi().alinabilecekDersler.map((d: { kod: string }) => d.kod)).toEqual(["ORN207"]);
    const { mimeType, schema } = gonderilenIstek().govde.generationConfig.responseFormat.text;
    expect(mimeType).toBe("APPLICATION_JSON");
    expect(schema.properties.oneriler.items.properties.dersKodu.enum).toEqual(["ORN207"]);
  });

  it("katalogda olmayan kodu ders bağlantısı olmadan kaydeder, yinelenen kodu bir kez alır", async () => {
    const satir = (dersKodu: string) => ({ dersKodu, gerekce: "Gerekçe", dayanaklar: ["HEDEF"] });
    modelYaziyor({ ozet: "Özet", oneriler: [satir("ORN999"), satir("ORN201"), satir("ORN201")], uyarilar: [] });
    const { oneri } = await (await oneriIste()).json();
    expect(oneri.dersler.map((d: { onerilenKod: string }) => d.onerilenKod)).toEqual(["ORN999", "ORN201"]);
    expect(oneri.dersler[0].ders).toBeNull();
  });

  it("boş öneri listesini açıklamayla döner ve uyarıları korur", async () => {
    modelYaziyor({ ozet: "Uygun ders yok.", oneriler: [], uyarilar: ["Hedef çok genel."] });
    const yanit = await oneriIste();
    expect(yanit.status).toBe(201);
    expect(await yanit.json()).toMatchObject({
      mesaj: "Bu bilgilerle uygun bir öneri bulunamadı.",
      oneri: { dersler: [], uyarilar: ["Hedef çok genel."] },
    });
  });

  it("alınabilecek ders kalmadıysa servisi çağırmaz", async () => {
    await planKur(["ORN103", "ORN201", "ORN203", "ORN204", "ORN205", "ORN207"]); // 30 AKTS
    const yanit = await oneriIste();
    expect(yanit.status).toBe(200);
    expect(await yanit.json()).toEqual({ oneri: null, mesaj: "Bu dönem için eklenebilecek ders bulunmuyor." });
    expect(geminiFetch).not.toHaveBeenCalled();
  });

  it("danışmanı, geçersiz kimliği ve olmayan planı servisi çağırmadan reddeder", async () => {
    expect((await oneriIste(planId, "danisman")).status).toBe(403);
    expect((await oneriIste("abc")).status).toBe(400);
    expect((await oneriIste(999_999)).status).toBe(404);
    expect(geminiFetch).not.toHaveBeenCalled();
  });
});

describe("AI önerisinin kural denetimi (AC-05)", () => {
  const satir = (dersKodu: string) => ({ dersKodu, gerekce: `${dersKodu} gerekçesi`, dayanaklar: ["HEDEF"] });
  const kabulEt = (id: number) =>
    kararRota.PATCH(
      new Request("http://localhost", {
        method: "PATCH",
        headers: { "x-rol": "ogrenci" },
        body: JSON.stringify({ karar: "KABUL" }),
      }),
      baglam(id),
    );

  it("katalogda olmayan ve ön koşulu eksik öneriyi işaretler, geçerli öneriyi korur (AC-05)", async () => {
    modelYaziyor({
      ozet: "Karma öneri.",
      oneriler: [satir("ORN999"), satir("ORN202"), satir("ORN205")],
      uyarilar: [],
    });

    const yanit = await oneriIste();
    expect(yanit.status).toBe(201);
    const { oneri } = await yanit.json();

    expect(oneri.dersler).toMatchObject([
      {
        onerilenKod: "ORN999",
        ders: null,
        ihlaller: [{ kuralNo: "K-04", mesaj: "ORN999 ders kataloğunda yok." }],
      },
      {
        onerilenKod: "ORN202",
        ders: { kod: "ORN202" },
        ihlaller: [{ kuralNo: "K-01", mesaj: "ORN202 için önce ORN103 dersini geçmelisiniz." }],
      },
      {
        onerilenKod: "ORN205",
        ders: { kod: "ORN205" },
        ihlaller: [],
      },
    ]);

    // İhlalli öneriler geçmişte de aynı ihlallerle okunur ve plana eklenemez; geçerli öneri eklenir.
    expect(await gecmisOku()).toEqual([oneri]);
    expect((await kabulEt(oneri.dersler[0].id)).status).toBe(409);
    expect((await kabulEt(oneri.dersler[1].id)).status).toBe(409);
    expect((await kabulEt(oneri.dersler[2].id)).status).toBe(200);
  });

  it("AKTS aşımı ve tekrar ihlallerini işaretler (AC-05)", async () => {
    await planKur(["ORN103", "ORN201", "ORN203", "ORN204", "ORN205"]); // 27 AKTS; yalnızca 3 AKTS kalır
    modelYaziyor({
      ozet: "Sınır ve tekrar denetimi.",
      oneriler: [satir("ORN206"), satir("ORN102"), satir("ORN203"), satir("ORN207")],
      uyarilar: [],
    });

    const { oneri } = await (await oneriIste()).json();
    expect(oneri.dersler).toMatchObject([
      {
        onerilenKod: "ORN206",
        ihlaller: [{ kuralNo: "K-02", mesaj: "Plan 32 AKTS; bu dönemin sınırı 30 AKTS." }],
      },
      {
        onerilenKod: "ORN102",
        ihlaller: [
          { kuralNo: "K-02", mesaj: "Plan 33 AKTS; bu dönemin sınırı 30 AKTS." },
          { kuralNo: "K-03", mesaj: "ORN102 dersini zaten geçtiniz." },
        ],
      },
      {
        onerilenKod: "ORN203",
        ihlaller: [{ kuralNo: "K-03", mesaj: "ORN203 planda birden çok kez var." }],
      },
      {
        onerilenKod: "ORN207",
        ihlaller: [],
      },
    ]);

    expect((await kabulEt(oneri.dersler[0].id)).status).toBe(409);
    expect((await kabulEt(oneri.dersler[1].id)).status).toBe(409);
    expect((await kabulEt(oneri.dersler[2].id)).status).toBe(409);
    expect((await kabulEt(oneri.dersler[3].id)).status).toBe(200);
  });

  it("plandaki başka bir dersin ihlalini geçerli öneriye yazmaz (AC-05)", async () => {
    await planKur(["ORN202"]); // Planda önceden ön koşulu eksik ders var
    modelYaziyor({
      ozet: "Geçerli öneri.",
      oneriler: [satir("ORN201"), satir("ORN301")],
      uyarilar: [],
    });

    const { oneri } = await (await oneriIste()).json();
    expect(oneri.dersler).toMatchObject([
      { onerilenKod: "ORN201", ihlaller: [] },
      {
        onerilenKod: "ORN301",
        ihlaller: [{ kuralNo: "K-01", mesaj: "ORN301 için önce ORN202 ve ORN205 derslerini geçmelisiniz." }],
      },
    ]);
  });
});

describe("AI hata akışı (FR-09)", () => {
  const ULASILAMIYOR = "Öneri servisine şu anda ulaşılamıyor. Planınızı elle kurmaya devam edebilirsiniz.";
  const SINIR = "Bugünkü öneri sınırı doldu. Planınızı elle kurabilirsiniz.";
  const KAPALI = "Öneri servisi şu anda kapalı.";
  const GECERSIZ = "Geçerli bir öneri üretilemedi. Yeniden deneyebilirsiniz.";

  async function hataBekle(durum: number, tur: string, hata: string) {
    const yanit = await oneriIste();
    expect(yanit.status).toBe(durum);
    expect(await yanit.json()).toEqual({ hata, detay: { tur } });
    expect(await gecmisOku()).toEqual([]);
  }

  it("servis kapalıyken hata döner, plan bozulmaz ve elle ders eklenir (AC-06)", async () => {
    geminiFetch.mockRejectedValue(new TypeError("fetch failed"));
    await hataBekle(503, "ULASILAMIYOR", ULASILAMIYOR);

    const dersIds = [dersIdleri.get("ORN203"), dersIdleri.get("ORN201")];
    const kayit = await planTekilRota.PATCH(
      new Request("http://localhost", { method: "PATCH", body: JSON.stringify({ dersIds }) }),
      baglam(planId),
    );
    expect(kayit.status).toBe(200);
    const plan = await (await planTekilRota.GET(new Request("http://localhost"), baglam(planId))).json();
    expect(plan.dersler.map((d: { kod: string }) => d.kod)).toEqual(["ORN201", "ORN203"]);
  });

  it("yanıt gelmezse çağrıyı 20 saniyede keser", async () => {
    const gercek = AbortSignal.timeout.bind(AbortSignal);
    const sure = vi.spyOn(AbortSignal, "timeout").mockImplementation(() => gercek(10));
    geminiFetch.mockImplementation(
      (_url, ayar) =>
        new Promise((_, reddet) => ayar?.signal?.addEventListener("abort", () => reddet(ayar.signal?.reason))),
    );
    await hataBekle(503, "ULASILAMIYOR", ULASILAMIYOR);
    expect(sure).toHaveBeenCalledWith(20_000);
  });

  it("anahtar yoksa servisi çağırmaz", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    await hataBekle(503, "KAPALI", KAPALI);
    expect(geminiFetch).not.toHaveBeenCalled();
  });

  it.each([
    [400, 503, "KAPALI", KAPALI], // Gemini geçersiz anahtarda 400 döner
    [403, 503, "KAPALI", KAPALI],
    [404, 503, "KAPALI", KAPALI],
    [429, 429, "SINIR_DOLDU", SINIR],
    [500, 503, "ULASILAMIYOR", ULASILAMIYOR],
    [503, 503, "ULASILAMIYOR", ULASILAMIYOR],
  ])("Gemini %i dönerse uygun mesajı gösterir", async (geminiDurumu, durum, tur, mesaj) => {
    geminiFetch.mockImplementation(async () => jsonYanit({ error: { message: "ayrıntı" } }, geminiDurumu));
    await hataBekle(durum, tur, mesaj);
  });

  it.each([
    ["JSON olmayan metin", "Önerim ORN201"],
    ["eksik alan", { ozet: "Özet", oneriler: [] }],
    ["dayanaksız öneri", { ozet: "Ö", oneriler: [{ dersKodu: "ORN201", gerekce: "G", dayanaklar: [] }], uyarilar: [] }],
    ["boş gerekçe", { ozet: "Ö", oneriler: [{ dersKodu: "ORN201", gerekce: " ", dayanaklar: ["HEDEF"] }], uyarilar: [] }],
  ])("şemaya uymayan yanıtı atar: %s", async (_ad, icerik) => {
    modelYaziyor(icerik);
    await hataBekle(502, "GECERSIZ_YANIT", GECERSIZ);
  });

  it("engellenen istemi ve JSON olmayan HTTP gövdesini geçersiz yanıt sayar", async () => {
    geminiFetch.mockImplementation(async () => jsonYanit({ promptFeedback: { blockReason: "SAFETY" } }));
    await hataBekle(502, "GECERSIZ_YANIT", GECERSIZ);
    geminiFetch.mockImplementation(async () => new Response("<html>"));
    await hataBekle(502, "GECERSIZ_YANIT", GECERSIZ);
  });

  it("sunucu kaydına yalnızca hata türünü ve HTTP kodunu yazar", async () => {
    geminiFetch.mockRejectedValue(new Error(`gizli ayrıntı ${ANAHTAR}`));
    await oneriIste();
    geminiFetch.mockImplementation(async () => jsonYanit({ error: { message: ANAHTAR } }, 404));
    await oneriIste();
    expect(hataKaydi.mock.calls).toEqual([
      ["AI önerisi alınamadı: ULASILAMIYOR"],
      ["AI önerisi alınamadı: KAPALI (HTTP 404)"],
    ]);
  });

  it("günde 50 çağrıdan sonra servisi çağırmaz, ertesi gün yeniden açılır", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-10T09:00:00Z") });
    await oneriIste(); // Kayıtlı öneri de, başarısız çağrı da sayılır.
    geminiFetch.mockRejectedValue(new TypeError("fetch failed"));
    for (let i = 0; i < 49; i++) await oneriIste();
    expect(geminiFetch).toHaveBeenCalledTimes(50);

    const yanit = await oneriIste();
    expect(yanit.status).toBe(429);
    expect(await yanit.json()).toEqual({ hata: SINIR, detay: { tur: "SINIR_DOLDU" } });
    expect(geminiFetch).toHaveBeenCalledTimes(50);

    vi.setSystemTime(new Date("2027-01-10T21:30:00Z")); // Türkiye'de ertesi gün
    await oneriIste();
    expect(geminiFetch).toHaveBeenCalledTimes(51);
  });

  it("uygulama yeniden başlasa da bugün kaydedilen önerileri sınıra sayar", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-02-10T09:00:00Z") });
    await veritabani.aiOneri.createMany({
      data: Array.from({ length: 50 }, () => ({ planId, ozet: "Özet", model: "m", istemSurumu: "1", tarih: new Date() })),
    });
    expect((await oneriIste()).status).toBe(429);
    expect(geminiFetch).not.toHaveBeenCalled();
  });
});
