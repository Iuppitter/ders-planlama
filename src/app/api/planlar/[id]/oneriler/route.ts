import { NextResponse } from "next/server";
import { onerileriGetir } from "@/lib/api/oneriler";
import { hataYaniti, idCoz } from "@/lib/api/yardimcilar";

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
