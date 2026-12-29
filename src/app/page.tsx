import Link from "next/link";
import { veritabani } from "@/lib/veritabani";

// Sayfa derleme sırasında değil, her istekte veri tabanından okunur.
export const dynamic = "force-dynamic";

export default async function AnaSayfa() {
  const [dersler, ogrenciler] = await Promise.all([
    veritabani.ders.findMany({ orderBy: { kod: "asc" } }),
    veritabani.ogrenci.findMany({ orderBy: { takmaAd: "asc" } }),
  ]);

  const toplamAkts = dersler.reduce((toplam, ders) => toplam + ders.akts, 0);

  return (
    <>
      <div className="sayfa-baslik">
        <div>
          <h1>Ders Planlama</h1>
          <p>Öğrenci profili, ders kataloğu özeti ve uygulama ekranlarına hızlı erişim.</p>
        </div>
        <div className="dugme-grubu">
          <Link href="/oneriler" className="dugme">
            AI Önerileri
          </Link>
          <Link href="/ders-secimi" className="dugme dugme-ana">
            Ders Seçimi
          </Link>
        </div>
      </div>

      <section className="ozet-grid" aria-label="Özet bilgiler">
        <div className="ozet-kart">
          <div className="ozet-etiket">Örnek öğrenci</div>
          <div className="ozet-deger">{ogrenciler.length}</div>
        </div>
        <div className="ozet-kart">
          <div className="ozet-etiket">Katalogdaki ders</div>
          <div className="ozet-deger">{dersler.length}</div>
        </div>
        <div className="ozet-kart">
          <div className="ozet-etiket">Katalog toplam AKTS</div>
          <div className="ozet-deger">{toplamAkts}</div>
        </div>
        <div className="ozet-kart">
          <div className="ozet-etiket">Ekran iskeleti</div>
          <div className="ozet-deger">4 ekran</div>
        </div>
      </section>

      <section className="izgara-3" aria-label="Uygulama bölümleri">
        <Link href="/ders-secimi" className="kart-baglanti">
          <strong>Ders Seçimi ve Plan →</strong>
          <span>Katalogdan ders seç, AKTS sınırını ve kural ihlallerini gör.</span>
        </Link>
        <Link href="/oneriler" className="kart-baglanti">
          <strong>AI Önerileri →</strong>
          <span>Hedefine göre gerekçeli tavsiyeler al ve karar geçmişini izle.</span>
        </Link>
        <Link href="/danisman" className="kart-baglanti">
          <strong>Danışman Paneli →</strong>
          <span>İncelemedeki planları değerlendir, onayla veya düzeltme iste.</span>
        </Link>
      </section>

      <div className="izgara-2 bolum-bosluk">
        <section className="kart" aria-labelledby="ogrenciler-baslik">
          <div className="kart-baslik">
            <h2 id="ogrenciler-baslik">Örnek öğrenciler</h2>
            <span className="rozet">Sentetik veri</span>
          </div>
          <ul className="liste">
            {ogrenciler.map((ogrenci) => (
              <li key={ogrenci.id} className="liste-satir">
                <div>
                  <div className="ders-kodu">{ogrenci.takmaAd}</div>
                  <div className="ikincil-metin">{ogrenci.hedef}</div>
                </div>
                <span className="rozet rozet-bilgi">{ogrenci.seviye}. yarıyıl</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="kart" aria-labelledby="katalog-baslik">
          <div className="kart-baslik">
            <h2 id="katalog-baslik">Ders kataloğu</h2>
            <span className="rozet">{dersler.length} ders</span>
          </div>
          <ul className="liste">
            {dersler.map((ders) => (
              <li key={ders.id} className="liste-satir">
                <div>
                  <span className="ders-kodu">{ders.kod}</span>{" "}
                  <span>{ders.ad}</span>
                </div>
                <span className="rozet">{ders.akts} AKTS</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
