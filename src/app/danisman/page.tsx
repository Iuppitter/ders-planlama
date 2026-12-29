import Link from "next/link";

export default function DanismanSayfasi() {
  return (
    <>
      <div className="sayfa-baslik">
        <div>
          <h1>Danışman Değerlendirme Paneli</h1>
          <p>Öğrenci planlarını inceleme, onaylama ve yorumla düzeltme isteme işlemleri bu ekranda yer alacak.</p>
        </div>
        <Link href="/" className="dugme">
          ← Panoya dön
        </Link>
      </div>

      <section className="izgara-2" aria-label="Sayfa düzeni yer tutucusu">
        <div className="kart">
          <div className="kart-baslik">
            <h2>Öğrenci plan kuyruğu</h2>
            <span className="rozet rozet-bilgi">P3-15.2</span>
          </div>
          <p className="ikincil-metin">
            Durum filtresiyle öğrenci planları ve canlı kural motoru sonuçları bu sütunda listelenecek.
          </p>
        </div>

        <div className="kart">
          <div className="kart-baslik">
            <h2>İnceleme ve karar formu</h2>
            <span className="rozet">FR-10</span>
          </div>
          <p className="ikincil-metin">
            Ders geçmişi, salt okunur AI öneri geçmişi ve yorum alanı (1–500 karakter) bu alanda yer alacak.
          </p>
        </div>
      </section>

      <div className="uyari-not bolum-bosluk" role="note">
        Bu onay örnek uygulama içinde geçerlidir, resmî ders kaydı onayı değildir.
      </div>
    </>
  );
}
