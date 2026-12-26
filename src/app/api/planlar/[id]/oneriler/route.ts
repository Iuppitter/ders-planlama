import { NextResponse } from "next/server";
import { oneriUret } from "@/lib/ai/oneri-servisi";
import { OneriHatasi } from "@/lib/ai/sozlesme";
import { onerileriGetir } from "@/lib/api/oneriler";
import { hataYaniti, idCoz, prismaHatasiniCevir, rolOku } from "@/lib/api/yardimcilar";

type Baglam = { params: Promise<{ id: string }> };

/** Öneri geçmişi (FR-08). Öğrenci de danışman da okuyabilir. */
export async function GET(_istek: Request, baglam: Baglam) {
  const { id: hamId } = await baglam.params;
  const id = idCoz(hamId);
  if (!id) return hataYaniti("Geçersiz plan kimliği.", 400);

  const oneriler = await onerileriGetir(id);
  if (!oneriler) return hataYaniti("Plan bulunamadı.", 404);
  return NextResponse.json(oneriler);
}

/**
 * Plan için yeni AI önerisi ister (FR-06). Yanıt: { oneri, mesaj }.
 * Gösterilecek ders yoksa mesaj nedenini söyler. Servis hatasında detay.tur hatanın türüdür (FR-09).
 */
export async function POST(istek: Request, baglam: Baglam) {
  if (rolOku(istek) === "danisman") {
    return hataYaniti("Öneriyi yalnızca öğrenci isteyebilir.", 403);
  }

  const { id: hamId } = await baglam.params;
  const id = idCoz(hamId);
  if (!id) return hataYaniti("Geçersiz plan kimliği.", 400);

  try {
    const sonuc = await oneriUret(id);
    if (sonuc.durum === "PLAN_YOK") return hataYaniti("Plan bulunamadı.", 404);
    if (sonuc.durum === "DERS_YOK") {
      return NextResponse.json({ oneri: null, mesaj: "Bu dönem için eklenebilecek ders bulunmuyor." });
    }
    const oneri = (await onerileriGetir(id))?.find((o) => o.id === sonuc.oneriId) ?? null;
    const mesaj = oneri?.dersler.length ? null : "Bu bilgilerle uygun bir öneri bulunamadı.";
    return NextResponse.json({ oneri, mesaj }, { status: 201 });
  } catch (hata) {
    if (hata instanceof OneriHatasi) {
      // Hedef, istem, yanıt ve anahtar kayda yazılmaz.
      console.error(`AI önerisi alınamadı: ${hata.tur}${hata.httpKodu ? ` (HTTP ${hata.httpKodu})` : ""}`);
      return hataYaniti(hata.message, hata.durum, { tur: hata.tur });
    }
    return prismaHatasiniCevir(hata);
  }
}
