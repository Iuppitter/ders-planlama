import Link from "next/link";

export default function OnerilerSayfasi() {
  return (
    <>
      <div className="sayfa-baslik">
        <div>
          <h1>AI Ders Önerileri</h1>
          <p>Gerekçeli ders tavsiyeleri, kural denetimi sonuçları ve öneri geçmişi bu ekranda yer alacak.</p>
        </div>
        <Link href="/ders-secimi" className="dugme">
          ← Ders seçimine dön
        </Link>
      </div>

      <div className="uyari uyari-ai" role="note">
        <strong>Yapay zekâ tavsiyesi.</strong> Resmî akademik danışmanlık kararının yerine geçmez. Son kararı siz
        verirsiniz.
      </div>

      <section className="izgara-2 bolum-bosluk" aria-label="Sayfa düzeni yer tutucusu">
        <div className="kart">
          <div className="kart-baslik">
            <h2>Öneri kartları ve öğrenci kararı</h2>
            <span className="rozet rozet-bilgi">P3-14</span>
          </div>
          <p className="ikincil-metin">
            Gerekçe, dayanak etiketleri ve kabul / düzenle / ret işlemleri bu alanda gösterilecek. Kurala uymayan
            öneriler plana eklenemeyecek.
          </p>
        </div>

        <div className="kart">
          <div className="kart-baslik">
            <h2>Öneri geçmişi</h2>
            <span className="rozet">FR-08</span>
          </div>
          <p className="ikincil-metin">
            Öneri özeti, model sürümü, istem sürümü ve verilen kararlar en yeni üstte listelenecek.
          </p>
        </div>
      </section>
    </>
  );
}
