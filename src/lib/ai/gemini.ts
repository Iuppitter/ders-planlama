import { SISTEM_ISTEMI } from "./istem";
import { istenenSema, OneriHatasi, OneriYaniti, type OneriGirdisi } from "./sozlesme";

// https://ai.google.dev/gemini-api/docs/generate-content/structured-output
const ADRES = "https://generativelanguage.googleapis.com/v1beta/models";
const ZAMAN_ASIMI_MS = 20_000;

type GeminiYaniti = {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
};

export type GeminiAyari = { anahtar: string; model: string };

export function geminiAyari(): GeminiAyari {
  const anahtar = process.env.GEMINI_API_KEY?.trim();
  if (!anahtar) throw new OneriHatasi("KAPALI");
  return { anahtar, model: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite" };
}

/** Gemini'den öneri ister ve biçimini denetler. Her başarısızlıkta OneriHatasi fırlatır. */
export async function geminidenOneriAl({ anahtar, model }: GeminiAyari, girdi: OneriGirdisi): Promise<OneriYaniti> {
  const kodlar = girdi.alinabilecekDersler.map((d) => d.kod) as [string, ...string[]];

  let durum: number;
  let govde: string;
  try {
    const yanit = await fetch(`${ADRES}/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": anahtar },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SISTEM_ISTEMI }] },
        contents: [{ role: "user", parts: [{ text: JSON.stringify(girdi) }] }],
        generationConfig: {
          maxOutputTokens: 4096,
          responseFormat: { text: { mimeType: "APPLICATION_JSON", schema: istenenSema(kodlar) } },
        },
        store: false,
      }),
      signal: AbortSignal.timeout(ZAMAN_ASIMI_MS),
    });
    durum = yanit.status;
    govde = await yanit.text();
  } catch {
    throw new OneriHatasi("ULASILAMIYOR");
  }

  if (durum === 429 || durum === 402) throw new OneriHatasi("SINIR_DOLDU", durum);
  if (durum >= 500) throw new OneriHatasi("ULASILAMIYOR", durum);
  // Geçersiz anahtar 400 veya 403, kapatılmış model 404 döner; yeniden denemek işe yaramaz.
  if (durum !== 200) throw new OneriHatasi("KAPALI", durum);

  try {
    const parcalar = (JSON.parse(govde) as GeminiYaniti).candidates?.[0]?.content?.parts ?? [];
    const metin = parcalar.filter((p) => !p.thought).map((p) => p.text ?? "").join("");
    return OneriYaniti.parse(JSON.parse(metin));
  } catch {
    throw new OneriHatasi("GECERSIZ_YANIT");
  }
}
