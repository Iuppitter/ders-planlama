import { z } from "zod";

// AI servisine giden ve servisten gelen verinin biçimi: docs/analiz/04-ai-tasarimi.md

export type OneriGirdisi = {
  hedef: string;
  tamamlananDersler: { kod: string; ad: string }[];
  alinabilecekDersler: { kod: string; ad: string; akts: number; onKosulOlduguDersler: string[] }[];
  planKisitlari: { aktsSiniri: number; kalanAkts: number };
};

const metin = (enFazla: number) => z.string().trim().min(1).max(enFazla);

export const OneriYaniti = z.object({
  ozet: metin(300),
  oneriler: z
    .array(
      z.object({
        dersKodu: metin(20),
        gerekce: metin(300),
        dayanaklar: z.array(z.enum(["HEDEF", "TAMAMLANAN_DERSLER", "PLAN_KISITLARI"])).min(1),
      }),
    )
    .max(6),
  uyarilar: z.array(metin(200)).max(5),
});
export type OneriYaniti = z.infer<typeof OneriYaniti>;

/** Modelden istenen JSON şeması. Ders kodu, alınabilecek derslerle sınırlanır; yanıt yine de denetlenir. */
export function istenenSema(dersKodlari: [string, ...string[]]) {
  const satir = OneriYaniti.shape.oneriler.element.extend({ dersKodu: z.enum(dersKodlari) });
  return z.toJSONSchema(OneriYaniti.extend({ oneriler: z.array(satir).max(6) }));
}

const hatalar = {
  ULASILAMIYOR: { durum: 503, mesaj: "Öneri servisine şu anda ulaşılamıyor. Planınızı elle kurmaya devam edebilirsiniz." },
  SINIR_DOLDU: { durum: 429, mesaj: "Bugünkü öneri sınırı doldu. Planınızı elle kurabilirsiniz." },
  KAPALI: { durum: 503, mesaj: "Öneri servisi şu anda kapalı." },
  GECERSIZ_YANIT: { durum: 502, mesaj: "Geçerli bir öneri üretilemedi. Yeniden deneyebilirsiniz." },
};

/** Kullanıcıya gösterilebilen öneri hatası. Mesaj sabittir; servisin ayrıntısını içermez. */
export class OneriHatasi extends Error {
  readonly durum: number;

  constructor(
    readonly tur: keyof typeof hatalar,
    /** AI servisinin HTTP kodu; yalnızca sunucu kaydına yazılır */
    readonly httpKodu?: number,
  ) {
    super(hatalar[tur].mesaj);
    this.durum = hatalar[tur].durum;
  }
}
