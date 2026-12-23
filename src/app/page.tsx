import { veritabani } from "@/lib/veritabani";

// Sayfa derleme sırasında değil, her istekte veri tabanından okunur.
export const dynamic = "force-dynamic";

export default async function AnaSayfa() {
  const [dersler, ogrenciler] = await Promise.all([
    veritabani.ders.findMany({ orderBy: { kod: "asc" } }),
    veritabani.ogrenci.findMany({ orderBy: { takmaAd: "asc" } }),
  ]);

  return (
    <main>
      <h1>Ders Planlama</h1>
      <p>Bütün dersler ve öğrenciler varsayımsaldır.</p>
      <h2>Örnek öğrenciler</h2>
      <ul>
        {ogrenciler.map((ogrenci) => (
          <li key={ogrenci.id}>
            {ogrenci.takmaAd}: {ogrenci.hedef}
          </li>
        ))}
      </ul>
      <h2>Ders kataloğu</h2>
      <ul>
        {dersler.map((ders) => (
          <li key={ders.id}>
            {ders.kod} {ders.ad}, {ders.akts} AKTS
          </li>
        ))}
      </ul>
    </main>
  );
}
