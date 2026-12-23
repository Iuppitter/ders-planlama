import type { PrismaClient } from "../src/generated/prisma/client";

// Bütün veriler sentetiktir. Dersler ve örnek öğrenci 1, docs/analiz/03-ornek-kurallar.md ile aynıdır.

const dersler = [
  { kod: "ORN101", ad: "Programlamaya Giriş", akts: 6, onKosullar: [] },
  { kod: "ORN102", ad: "Veri Yapıları", akts: 6, onKosullar: ["ORN101"] },
  { kod: "ORN103", ad: "Ayrık Matematik", akts: 5, onKosullar: [] },
  { kod: "ORN104", ad: "Matematik I", akts: 6, onKosullar: [] },
  { kod: "ORN201", ad: "Veri Tabanı Sistemleri", akts: 6, onKosullar: ["ORN102"] },
  { kod: "ORN202", ad: "Algoritma Analizi", akts: 6, onKosullar: ["ORN102", "ORN103"] },
  { kod: "ORN203", ad: "Web Programlama", akts: 5, onKosullar: ["ORN101"] },
  { kod: "ORN204", ad: "İşletim Sistemleri", akts: 6, onKosullar: ["ORN102"] },
  { kod: "ORN205", ad: "Olasılık ve İstatistik", akts: 5, onKosullar: ["ORN104"] },
  { kod: "ORN206", ad: "Yazılım Mühendisliği", akts: 5, onKosullar: ["ORN102"] },
  { kod: "ORN207", ad: "Teknik İletişim", akts: 3, onKosullar: [] },
  { kod: "ORN301", ad: "Makine Öğrenmesi", akts: 6, onKosullar: ["ORN202", "ORN205"] },
];

const ders = (kod: string) => ({ connect: { kod } });

/** Boş veri tabanını doldurur. Kayıt varsa hiçbir şey yazmadan false döner. */
export async function ornekVeriYukle(istemci: PrismaClient): Promise<boolean> {
  return istemci.$transaction(async (vt) => {
    const doluMu =
      (await vt.ders.count()) + (await vt.donem.count()) + (await vt.ogrenci.count()) + (await vt.danisman.count());
    if (doluMu > 0) return false;

    await vt.ders.createMany({ data: dersler.map(({ kod, ad, akts }) => ({ kod, ad, akts })) });
    for (const { kod, onKosullar } of dersler) {
      for (const onKosul of onKosullar) {
        await vt.onKosul.create({ data: { ders: ders(kod), onKosulDers: ders(onKosul) } });
      }
    }

    const guz2025 = await vt.donem.create({ data: { yil: 2025, ad: "GUZ", maxAkts: 30 } });
    const bahar2025 = await vt.donem.create({ data: { yil: 2025, ad: "BAHAR", maxAkts: 30 } });
    const guz2026 = await vt.donem.create({ data: { yil: 2026, ad: "GUZ", maxAkts: 30 } });

    const danisman = await vt.danisman.create({ data: { takmaAd: "ornek-danisman-1" } });

    // Planı yok: öğrenci planı ekrandan kurar (AC-01).
    await vt.ogrenci.create({
      data: {
        takmaAd: "ornek-ogrenci-1",
        hedef: "Veri ve yapay zekâ alanında ilerlemek",
        seviye: 2,
        kayitlar: {
          create: [
            { ders: ders("ORN101"), donem: { connect: { id: guz2025.id } }, durum: "GECTI" },
            { ders: ders("ORN104"), donem: { connect: { id: guz2025.id } }, durum: "GECTI" },
            { ders: ders("ORN102"), donem: { connect: { id: bahar2025.id } }, durum: "GECTI" },
            { ders: ders("ORN103"), donem: { connect: { id: bahar2025.id } }, durum: "KALDI" },
          ],
        },
      },
    });

    // Üç dersi geçmiş, planında iki ders var (AC-11); danışman düzeltme istemiş.
    const ogrenci2 = await vt.ogrenci.create({
      data: {
        takmaAd: "ornek-ogrenci-2",
        hedef: "Web geliştirici olmak",
        seviye: 2,
        kayitlar: {
          create: [
            { ders: ders("ORN101"), donem: { connect: { id: guz2025.id } }, durum: "GECTI" },
            { ders: ders("ORN103"), donem: { connect: { id: guz2025.id } }, durum: "GECTI" },
            { ders: ders("ORN102"), donem: { connect: { id: bahar2025.id } }, durum: "GECTI" },
          ],
        },
      },
    });

    await vt.donemPlani.create({
      data: {
        ogrenci: { connect: { id: ogrenci2.id } },
        donem: { connect: { id: guz2026.id } },
        durum: "DUZELTME_ISTENDI",
        dersler: { create: [{ ders: ders("ORN201") }, { ders: ders("ORN203") }] },
        degerlendirmeler: {
          create: {
            danisman: { connect: { id: danisman.id } },
            karar: "DUZELTME_ISTENDI",
            yorum: "Hedefin için Yazılım Mühendisliği dersini de düşün.",
          },
        },
        // Elle yazılmış örnek kayıt; AI servisi çağrılmadı.
        oneriler: {
          create: {
            ozet: "Web hedefi için uygulama derslerine öncelik verildi.",
            model: "ornek-kayit",
            istemSurumu: "ornek",
            uyarilar: { create: { metin: "Ders saatleri bilinmediği için çakışma denetlenmedi." } },
            dersler: {
              create: [
                {
                  onerilenKod: "ORN206",
                  ders: ders("ORN206"),
                  gerekce: "Web projelerini ekip içinde geliştirme hedefini destekler.",
                  hedefDayanagi: true,
                  tamamlananDerslerDayanagi: true,
                  planKisitlariDayanagi: false,
                },
                {
                  onerilenKod: "ORN999",
                  gerekce: "Web hedefiyle ilgili görünüyor.",
                  hedefDayanagi: true,
                  tamamlananDerslerDayanagi: false,
                  planKisitlariDayanagi: false,
                  ihlaller: { create: { kuralNo: "K-04", mesaj: "ORN999 ders kataloğunda yok." } },
                },
              ],
            },
          },
        },
      },
    });

    return true;
  });
}
