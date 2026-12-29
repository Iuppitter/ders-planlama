export type DonemOzeti = {
  id: number;
  yil: number;
  ad: "GUZ" | "BAHAR";
  maxAkts: number;
};

export type PlanDurumu = "TASLAK" | "INCELEMEDE" | "DUZELTME_ISTENDI" | "ONAYLANDI";

export type DersOzeti = {
  id: number;
  kod: string;
  ad: string;
  akts: number;
  onKosullar: Array<{ id: number; kod: string; ad: string }>;
};

export type OgrenciOzeti = {
  id: number;
  takmaAd: string;
  hedef: string;
  seviye: number;
};

export type DersKaydiOzeti = {
  id: number;
  durum: "DEVAM" | "GECTI" | "KALDI";
  ders: { id: number; kod: string; ad: string; akts: number };
  donem: DonemOzeti;
};

export type DegerlendirmeOzeti = {
  id: number;
  karar: "ONAYLANDI" | "DUZELTME_ISTENDI";
  yorum: string | null;
  tarih: string;
  danisman: { id: number; takmaAd: string };
};

export type IhlalOzeti = {
  kuralNo: "K-01" | "K-02" | "K-03";
  dersKodlari: string[];
  mesaj: string;
};

export type PlanOzeti = {
  id: number;
  ogrenciId: number;
  donemId: number;
  durum: PlanDurumu;
  olusturulma: string;
  guncellenme: string;
  donem: DonemOzeti;
  dersler: DersOzeti[];
  toplamAkts: number;
  ihlaller: IhlalOzeti[];
  degerlendirmeler: DegerlendirmeOzeti[];
};

export function donemAdi(donem: Pick<DonemOzeti, "yil" | "ad">): string {
  return `${donem.yil} ${donem.ad === "GUZ" ? "Güz" : "Bahar"}`;
}

export function planDurumBilgisi(durum: PlanDurumu | null): { etiket: string; sinif: string; ikon: string } {
  switch (durum) {
    case "TASLAK":
      return { etiket: "Taslak", sinif: "rozet", ikon: "●" };
    case "INCELEMEDE":
      return { etiket: "İncelemede", sinif: "rozet rozet-bilgi", ikon: "●" };
    case "DUZELTME_ISTENDI":
      return { etiket: "Düzeltme istendi", sinif: "rozet rozet-uyari", ikon: "▲" };
    case "ONAYLANDI":
      return { etiket: "Onaylandı", sinif: "rozet rozet-basari", ikon: "✓" };
    default:
      return { etiket: "Plan yok", sinif: "rozet", ikon: "○" };
  }
}

export function tarihBicimle(tarih: string): string {
  const nesne = new Date(tarih);
  if (Number.isNaN(nesne.getTime())) return tarih;
  return nesne.toLocaleString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const SECILI_OGRENCI_ANAHTARI = "ders-planlama:secili-ogrenci-id";
export const SECILI_DONEM_ANAHTARI = "ders-planlama:secili-donem-id";

export type OneriDayanak = "HEDEF" | "TAMAMLANAN_DERSLER" | "PLAN_KISITLARI";
export type OneriKarari = "BEKLIYOR" | "KABUL" | "DUZENLENDI" | "RED";

export type OneriDersiOzeti = {
  id: number;
  onerilenKod: string;
  ders: { id: number; kod: string; ad: string; akts: number } | null;
  gerekce: string;
  dayanaklar: OneriDayanak[];
  karar: OneriKarari;
  kararTarihi: string | null;
  secilenDers: { id: number; kod: string; ad: string; akts: number } | null;
  ihlaller: Array<{ kuralNo: string; mesaj: string }>;
};

export type OneriOzeti = {
  id: number;
  ozet: string;
  model: string;
  istemSurumu: string;
  tarih: string;
  uyarilar: string[];
  dersler: OneriDersiOzeti[];
};

export function oneriKararBilgisi(karar: OneriKarari): { etiket: string; sinif: string; ikon: string } {
  switch (karar) {
    case "KABUL":
      return { etiket: "Kabul edildi", sinif: "rozet rozet-basari", ikon: "✓" };
    case "DUZENLENDI":
      return { etiket: "Düzenlendi", sinif: "rozet rozet-bilgi", ikon: "✎" };
    case "RED":
      return { etiket: "Reddedildi", sinif: "rozet", ikon: "✕" };
    default:
      return { etiket: "Bekliyor", sinif: "rozet rozet-uyari", ikon: "●" };
  }
}

export function dayanakEtiketi(dayanak: OneriDayanak): string {
  switch (dayanak) {
    case "HEDEF":
      return "HEDEF";
    case "TAMAMLANAN_DERSLER":
      return "TAMAMLANAN_DERSLER";
    case "PLAN_KISITLARI":
      return "PLAN_KISITLARI";
  }
}
