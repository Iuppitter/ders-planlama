import Link from "next/link";

export default function DersSecimiSayfasi() {
  return (
    <>
      <div className="sayfa-baslik">
        <div>
          <h1>Ders Seçimi ve Dönem Planı</h1>
          <p>Dönem planı oluşturma, katalog filtreleme ve kural motoru denetimi bu ekranda yer alacak.</p>
        </div>
        <Link href="/" className="dugme">
          ← Panoya dön
        </Link>
      </div>

      <section className="izgara-2" aria-label="Sayfa düzeni yer tutucusu">
        <div className="kart">
          <div className="kart-baslik">
            <h2>Ders kataloğu</h2>
            <span className="rozet rozet-bilgi">P3-09</span>
          </div>
          <p className="ikincil-metin">
            Katalog arama, uygunluk filtresi ve plana ekleme/çıkarma işlemleri burada gösterilecek.
          </p>
        </div>

        <div className="kart">
          <div className="kart-baslik">
            <h2>Seçili plan ve kural denetimi</h2>
            <span className="rozet">K-01 · K-02 · K-03</span>
          </div>
          <p className="ikincil-metin">
            Toplam AKTS göstergesi, eksik ön koşul ve ders tekrarı uyarıları AI kullanmadan burada çalışacak.
          </p>
        </div>
      </section>
    </>
  );
}
