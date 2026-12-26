// Kurallar varsayımsaldır ve docs/analiz/03-ornek-kurallar.md belgesinde tanımlıdır.
// Motor veri tabanına veya AI servisine erişmez; aynı girdi her zaman aynı sonucu verir.

export type Donem = { yil: number; ad: "GUZ" | "BAHAR" };

export type PlanDersi = { kod: string; akts: number; onKosullar: string[] };

export type DersGecmisi = { dersKodu: string; durum: "DEVAM" | "GECTI" | "KALDI"; donem: Donem };

export type DenetimGirdisi = {
  donem: Donem & { maxAkts: number };
  dersler: PlanDersi[];
  /** Yalnızca planın sahibi olan öğrencinin kayıtları */
  gecmis: DersGecmisi[];
};

export type Ihlal = { kuralNo: "K-01" | "K-02" | "K-03"; dersKodlari: string[]; mesaj: string };

/** Plandaki bütün ihlalleri kural ve ders koduna göre sıralı döner. Liste boşsa plan uygundur. */
export function planiDenetle({ donem, dersler, gecmis }: DenetimGirdisi): Ihlal[] {
  const gecilenler = new Set(
    gecmis.filter((k) => k.durum === "GECTI" && onceMi(k.donem, donem)).map((k) => k.dersKodu),
  );
  // Çift kayıt K-03'te bildirilir; diğer kurallarda ders bir kez sayılır.
  const tekilDersler = [...new Map(dersler.map((d) => [d.kod, d])).values()].sort((a, b) => kodSirasi(a.kod, b.kod));

  return [
    ...onKosulIhlalleri(tekilDersler, gecilenler),
    ...aktsIhlalleri(tekilDersler, donem.maxAkts),
    ...tekrarIhlalleri(tekilDersler, dersler, gecilenler),
  ];
}

function onKosulIhlalleri(dersler: PlanDersi[], gecilenler: Set<string>): Ihlal[] {
  return dersler.flatMap(({ kod, onKosullar }) => {
    const eksikler = onKosullar.filter((onKosul) => !gecilenler.has(onKosul)).sort(kodSirasi);
    if (eksikler.length === 0) return [];
    const mesaj = `${kod} için önce ${listele(eksikler)} ${eksikler.length > 1 ? "derslerini" : "dersini"} geçmelisiniz.`;
    return [{ kuralNo: "K-01", dersKodlari: [kod], mesaj }];
  });
}

function aktsIhlalleri(dersler: PlanDersi[], maxAkts: number): Ihlal[] {
  const toplam = dersler.reduce((t, d) => t + d.akts, 0);
  if (toplam <= maxAkts) return [];
  return [
    {
      kuralNo: "K-02",
      dersKodlari: dersler.map((d) => d.kod),
      mesaj: `Plan ${toplam} AKTS; bu dönemin sınırı ${maxAkts} AKTS.`,
    },
  ];
}

function tekrarIhlalleri(tekilDersler: PlanDersi[], dersler: PlanDersi[], gecilenler: Set<string>): Ihlal[] {
  return tekilDersler.flatMap(({ kod }) => {
    const mesajlar: string[] = [];
    if (gecilenler.has(kod)) mesajlar.push(`${kod} dersini zaten geçtiniz.`);
    if (dersler.filter((d) => d.kod === kod).length > 1) mesajlar.push(`${kod} planda birden çok kez var.`);
    return mesajlar.map((mesaj): Ihlal => ({ kuralNo: "K-03", dersKodlari: [kod], mesaj }));
  });
}

/** Aynı akademik yılda güz, bahardan önce gelir. */
export function onceMi(a: Donem, b: Donem): boolean {
  return a.yil !== b.yil ? a.yil < b.yil : a.ad === "GUZ" && b.ad === "BAHAR";
}

function kodSirasi(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function listele(kodlar: string[]): string {
  return kodlar.length < 2 ? kodlar.join("") : `${kodlar.slice(0, -1).join(", ")} ve ${kodlar.at(-1)}`;
}
