"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  donemAdi,
  planDurumBilgisi,
  SECILI_OGRENCI_ANAHTARI,
  tarihBicimle,
  type DersKaydiOzeti,
  type DonemOzeti,
  type OgrenciOzeti,
  type PlanOzeti,
} from "@/lib/ui-bicim";

type OgrenciDetay = OgrenciOzeti & {
  kayitlar: DersKaydiOzeti[];
};

type Props = {
  baslangicOgrencileri: OgrenciOzeti[];
  aktifDonem: DonemOzeti | null;
  baslangicOgrenciId: number | null;
};

export function OgrenciPanosu({ baslangicOgrencileri, aktifDonem, baslangicOgrenciId }: Props) {
  const [ogrenciler, setOgrenciler] = useState<OgrenciOzeti[]>(baslangicOgrencileri);
  const [seciliId, setSeciliId] = useState<number | null>(
    baslangicOgrenciId ?? baslangicOgrencileri[0]?.id ?? null,
  );
  const [detay, setDetay] = useState<OgrenciDetay | null>(null);
  const [plan, setPlan] = useState<PlanOzeti | null>(null);
  const [yukleniyor, setYukleniyor] = useState(
    Boolean(baslangicOgrenciId ?? baslangicOgrencileri[0]?.id),
  );
  const [yuklemeHatasi, setYuklemeHatasi] = useState<string | null>(null);

  // Profil formu
  const [takmaAd, setTakmaAd] = useState("");
  const [seviye, setSeviye] = useState(1);
  const [hedef, setHedef] = useState("");
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [formHatasi, setFormHatasi] = useState<string | null>(null);
  const [hedefHatasi, setHedefHatasi] = useState<string | null>(null);
  const [takmaAdHatasi, setTakmaAdHatasi] = useState<string | null>(null);
  const [basariMesaji, setBasariMesaji] = useState<string | null>(null);

  useEffect(() => {
    if (!seciliId) return;
    let iptal = false;

    try {
      window.localStorage.setItem(SECILI_OGRENCI_ANAHTARI, String(seciliId));
    } catch {
      // Depolama yoksa yok say.
    }
    const url = new URL(window.location.href);
    if (url.searchParams.get("ogrenci") !== String(seciliId)) {
      url.searchParams.set("ogrenci", String(seciliId));
      window.history.replaceState(null, "", url.toString());
    }

    const planSorgu = aktifDonem
      ? `/api/planlar?ogrenciId=${seciliId}&donemId=${aktifDonem.id}`
      : `/api/planlar?ogrenciId=${seciliId}`;

    void (async () => {
      try {
        const [ogrenciYanit, planYanit] = await Promise.all([
          fetch(`/api/ogrenciler/${seciliId}`, { cache: "no-store" }),
          fetch(planSorgu, { cache: "no-store" }),
        ]);

        if (!ogrenciYanit.ok) {
          const hata = (await ogrenciYanit.json().catch(() => null)) as { hata?: string } | null;
          throw new Error(hata?.hata ?? "Öğrenci bilgileri yüklenemedi.");
        }
        const ogrenciVeri = (await ogrenciYanit.json()) as OgrenciDetay;
        const planListesi = planYanit.ok ? ((await planYanit.json()) as PlanOzeti[]) : [];
        if (iptal) return;

        setDetay(ogrenciVeri);
        setPlan(planListesi.at(-1) ?? null);
        setTakmaAd(ogrenciVeri.takmaAd);
        setSeviye(ogrenciVeri.seviye);
        setHedef(ogrenciVeri.hedef);
        setYuklemeHatasi(null);
      } catch (hata) {
        if (iptal) return;
        setYuklemeHatasi(hata instanceof Error ? hata.message : "Beklenmeyen bir hata oluştu.");
      } finally {
        if (!iptal) setYukleniyor(false);
      }
    })();

    return () => {
      iptal = true;
    };
  }, [seciliId, aktifDonem]);

  function ogrenciSecildi(yeniId: number) {
    setYukleniyor(true);
    setYuklemeHatasi(null);
    setFormHatasi(null);
    setHedefHatasi(null);
    setTakmaAdHatasi(null);
    setBasariMesaji(null);
    setSeciliId(yeniId);
  }

  async function profiliKaydet(olay: React.FormEvent<HTMLFormElement>) {
    olay.preventDefault();
    if (!seciliId) return;

    setFormHatasi(null);
    setHedefHatasi(null);
    setTakmaAdHatasi(null);
    setBasariMesaji(null);

    const temizTakmaAd = takmaAd.trim();
    const temizHedef = hedef.trim();
    let hatali = false;

    if (!temizTakmaAd) {
      setTakmaAdHatasi("Takma ad boş bırakılamaz.");
      hatali = true;
    }
    if (temizHedef.length === 0 || temizHedef.length > 300) {
      setHedefHatasi("Hedef 1 ile 300 karakter arasında olmalıdır.");
      hatali = true;
    }
    if (hatali) return;

    setKaydediliyor(true);
    try {
      const yanit = await fetch(`/api/ogrenciler/${seciliId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-rol": "ogrenci" },
        body: JSON.stringify({ takmaAd: temizTakmaAd, hedef: temizHedef, seviye }),
      });
      const veri = (await yanit.json()) as OgrenciOzeti & { hata?: string };
      if (!yanit.ok) {
        const mesaj = veri.hata ?? "Profil kaydedilemedi.";
        if (mesaj.toLowerCase().includes("hedef")) setHedefHatasi(mesaj);
        else if (mesaj.toLowerCase().includes("takma")) setTakmaAdHatasi(mesaj);
        else setFormHatasi(mesaj);
        return;
      }

      setDetay((onceki) => (onceki ? { ...onceki, ...veri } : onceki));
      setOgrenciler((liste) => liste.map((o) => (o.id === veri.id ? { ...o, ...veri } : o)));
      setTakmaAd(veri.takmaAd);
      setHedef(veri.hedef);
      setSeviye(veri.seviye);
      setBasariMesaji("Profil kaydedildi. Sayfayı yenilediğinizde güncel bilgiler korunur.");
    } catch {
      setFormHatasi("Sunucuya bağlanılamadı. Lütfen yeniden deneyin.");
    } finally {
      setKaydediliyor(false);
    }
  }

  const tamamlananDersler = detay?.kayitlar.filter((k) => k.durum === "GECTI") ?? [];
  const kalinanDersler = detay?.kayitlar.filter((k) => k.durum === "KALDI") ?? [];
  const planlananDersler = plan?.dersler ?? [];
  const durum = planDurumBilgisi(plan?.durum ?? null);
  const sonDegerlendirme = plan?.degerlendirmeler[0] ?? null;
  const maxAkts = plan?.donem.maxAkts ?? aktifDonem?.maxAkts ?? 30;
  const toplamAkts = plan?.toplamAkts ?? 0;
  const planBaglantisi = seciliId
    ? `/ders-secimi?ogrenci=${seciliId}${aktifDonem ? `&donem=${aktifDonem.id}` : ""}`
    : "/ders-secimi";
  const oneriBaglantisi = seciliId ? `/oneriler?ogrenci=${seciliId}` : "/oneriler";

  return (
    <>
      <div className="sayfa-baslik">
        <div>
          <h1>Öğrenci Panosu</h1>
          <p>Profilini ve hedefini güncelle, tamamladığın ve planladığın dersleri ayrı listelerde incele.</p>
        </div>
        <div className="ust-aksiyonlar">
          <div className="alan alan-satir-ici">
            <label htmlFor="ogrenci-sec">Örnek öğrenci</label>
            <select
              id="ogrenci-sec"
              className="girdi"
              value={seciliId ?? ""}
              onChange={(e) => ogrenciSecildi(Number(e.target.value))}
            >
              {ogrenciler.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.takmaAd} ({o.seviye}. yarıyıl)
                </option>
              ))}
            </select>
          </div>
          <div className="dugme-grubu">
            <Link href={oneriBaglantisi} className="dugme">
              AI Önerileri
            </Link>
            <Link href={planBaglantisi} className="dugme dugme-ana">
              Ders Seç / Planı Düzenle
            </Link>
          </div>
        </div>
      </div>

      {yuklemeHatasi && (
        <div className="uyari uyari-hata bolum-alt" role="alert">
          <strong>✕ Hata:</strong> {yuklemeHatasi}
        </div>
      )}

      {ogrenciler.length === 0 ? (
        <div className="kart">
          <p className="ikincil-metin">Veri tabanında henüz örnek öğrenci bulunmuyor.</p>
        </div>
      ) : (
        <>
          <section className="ozet-grid" aria-label="Dönem özeti">
            <div className="ozet-kart">
              <div className="ozet-etiket">Plan durumu</div>
              <div className="ozet-deger-rozet">
                <span className={durum.sinif}>
                  {durum.ikon} {durum.etiket}
                </span>
              </div>
              <div className="ozet-alt">
                {aktifDonem ? `${donemAdi(aktifDonem)} dönemi` : "Aktif dönem yok"}
              </div>
            </div>
            <div className="ozet-kart">
              <div className="ozet-etiket">Planlanan AKTS</div>
              <div className={`ozet-deger${toplamAkts > maxAkts ? " metin-hata" : ""}`}>
                {toplamAkts} / {maxAkts}
              </div>
              <div className="ozet-alt">
                {toplamAkts > maxAkts
                  ? `Sınır ${toplamAkts - maxAkts} AKTS aşıldı`
                  : `Kalan boşluk: ${maxAkts - toplamAkts} AKTS`}
              </div>
            </div>
            <div className="ozet-kart">
              <div className="ozet-etiket">Tamamlanan ders</div>
              <div className="ozet-deger">{tamamlananDersler.length} ders</div>
              <div className="ozet-alt">
                Toplam {tamamlananDersler.reduce((t, k) => t + k.ders.akts, 0)} AKTS geçildi
              </div>
            </div>
            <div className="ozet-kart">
              <div className="ozet-etiket">Planlanan ders</div>
              <div className="ozet-deger">{planlananDersler.length} ders</div>
              <div className="ozet-alt">
                {plan ? `Kural ihlali: ${plan.ihlaller.length}` : "Henüz plan kaydedilmedi"}
              </div>
            </div>
          </section>

          <div className="izgara-2">
            {/* Sol sütun: Profil formu + Danışman değerlendirmesi */}
            <div className="yigin">
              <section className="kart" aria-labelledby="profil-baslik">
                <div className="kart-baslik">
                  <h2 id="profil-baslik">Öğrenci Profili ve Hedef</h2>
                  <span className="rozet">FR-01</span>
                </div>

                {yukleniyor && !detay ? (
                  <p className="ikincil-metin">Öğrenci bilgileri yükleniyor…</p>
                ) : (
                  <form className="form-yigin" onSubmit={profiliKaydet} noValidate>
                    <div className="form-iki-sutun">
                      <div className="alan">
                        <label htmlFor="profil-takma-ad">Takma ad (zorunlu)</label>
                        <input
                          id="profil-takma-ad"
                          type="text"
                          className={`girdi${takmaAdHatasi ? " girdi-hata" : ""}`}
                          value={takmaAd}
                          onChange={(e) => {
                            setTakmaAd(e.target.value);
                            setTakmaAdHatasi(null);
                          }}
                          aria-invalid={Boolean(takmaAdHatasi)}
                          aria-describedby={takmaAdHatasi ? "takma-ad-hata" : undefined}
                        />
                        {takmaAdHatasi && (
                          <div id="takma-ad-hata" className="alan-hata" role="alert">
                            ✕ {takmaAdHatasi}
                          </div>
                        )}
                      </div>

                      <div className="alan">
                        <label htmlFor="profil-seviye">Seviye / Yarıyıl (1–8)</label>
                        <select
                          id="profil-seviye"
                          className="girdi"
                          value={seviye}
                          onChange={(e) => setSeviye(Number(e.target.value))}
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8].map((yariyil) => (
                            <option key={yariyil} value={yariyil}>
                              {yariyil}. yarıyıl
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="alan">
                      <label htmlFor="profil-hedef">Akademik hedef (1–300 karakter, zorunlu)</label>
                      <textarea
                        id="profil-hedef"
                        rows={3}
                        maxLength={300}
                        className={`girdi${hedefHatasi ? " girdi-hata" : ""}`}
                        value={hedef}
                        onChange={(e) => {
                          setHedef(e.target.value);
                          setHedefHatasi(null);
                        }}
                        aria-invalid={Boolean(hedefHatasi)}
                        aria-describedby={`hedef-ipucu${hedefHatasi ? " hedef-hata" : ""}`}
                      />
                      <div className="alan-alt-satir">
                        <span id="hedef-ipucu" className="alan-ipucu">
                          Adınızı, numaranızı veya başka kişisel bilgileri yazmayın.
                        </span>
                        <span className="alan-ipucu">{hedef.trim().length} / 300</span>
                      </div>
                      {hedefHatasi && (
                        <div id="hedef-hata" className="alan-hata" role="alert">
                          ✕ {hedefHatasi}
                        </div>
                      )}
                    </div>

                    {formHatasi && (
                      <div className="uyari uyari-hata" role="alert">
                        ✕ {formHatasi}
                      </div>
                    )}

                    {basariMesaji && (
                      <div className="uyari uyari-basari" role="status">
                        ✓ {basariMesaji}
                      </div>
                    )}

                    <div className="kart-alt-satir">
                      <span className="ikincil-metin">
                        Değişiklikler veri tabanına kaydedilir.
                      </span>
                      <button type="submit" className="dugme dugme-ana" disabled={kaydediliyor || yukleniyor}>
                        {kaydediliyor ? "Kaydediliyor…" : "Profili kaydet"}
                      </button>
                    </div>
                  </form>
                )}
              </section>

              <section className="kart" aria-labelledby="danisman-baslik">
                <div className="kart-baslik">
                  <h2 id="danisman-baslik">Son Danışman Değerlendirmesi</h2>
                  <span className={durum.sinif}>
                    {durum.ikon} {durum.etiket}
                  </span>
                </div>

                {sonDegerlendirme ? (
                  <div
                    className={`uyari ${
                      sonDegerlendirme.karar === "ONAYLANDI" ? "uyari-basari" : "uyari-uyari"
                    }`}
                  >
                    <strong>{sonDegerlendirme.danisman.takmaAd}</strong> ·{" "}
                    {tarihBicimle(sonDegerlendirme.tarih)}
                    {sonDegerlendirme.yorum ? (
                      <p className="uyari-paragraf">“{sonDegerlendirme.yorum}”</p>
                    ) : (
                      <p className="uyari-paragraf">Yorum bırakılmadı.</p>
                    )}
                  </div>
                ) : (
                  <p className="ikincil-metin">
                    Bu dönem planı için henüz danışman değerlendirmesi bulunmuyor.
                  </p>
                )}

                <div className="uyari-not bolum-bosluk">
                  Bu onay örnek uygulama içinde geçerlidir, resmî ders kaydı onayı değildir.
                </div>
              </section>
            </div>

            {/* Sağ sütun: Tamamlanan ve Planlanan dersler ayrı listelerde (FR-03, AC-11) */}
            <div className="yigin">
              <section className="kart" aria-labelledby="tamamlanan-baslik">
                <div className="kart-baslik">
                  <h2 id="tamamlanan-baslik">Tamamlanan Dersler ({tamamlananDersler.length})</h2>
                  <span className="rozet rozet-basari">✓ Geçildi</span>
                </div>

                {tamamlananDersler.length === 0 ? (
                  <p className="ikincil-metin">Henüz tamamlanmış ders kaydı yok.</p>
                ) : (
                  <ul className="liste">
                    {tamamlananDersler.map((kayit) => (
                      <li key={kayit.id} className="liste-satir liste-satir-basari">
                        <div>
                          <span className="ders-kodu">{kayit.ders.kod}</span> {kayit.ders.ad}
                          <div className="ikincil-metin">{donemAdi(kayit.donem)}</div>
                        </div>
                        <span className="rozet">{kayit.ders.akts} AKTS</span>
                      </li>
                    ))}
                  </ul>
                )}

                {kalinanDersler.length > 0 && (
                  <div className="uyari uyari-uyari bolum-bosluk">
                    <strong>▲ Kalınan dersler (tekrar alınabilir):</strong>{" "}
                    {kalinanDersler.map((k) => `${k.ders.kod} ${k.ders.ad}`).join(", ")}
                  </div>
                )}
              </section>

              <section className="kart" aria-labelledby="planlanan-baslik">
                <div className="kart-baslik">
                  <h2 id="planlanan-baslik">
                    Planlanan Dersler ({planlananDersler.length})
                  </h2>
                  {plan && plan.ihlaller.length > 0 ? (
                    <span className="rozet rozet-hata">✕ {plan.ihlaller.length} ihlal</span>
                  ) : (
                    <span className="rozet rozet-basari">✓ Kural ihlali yok</span>
                  )}
                </div>

                {planlananDersler.length === 0 ? (
                  <p className="ikincil-metin">
                    Bu dönem için planlanmış ders yok. “Ders Seç / Planı Düzenle” ekranından ders ekleyebilirsiniz.
                  </p>
                ) : (
                  <ul className="liste">
                    {planlananDersler.map((ders) => (
                      <li key={ders.id} className="liste-satir">
                        <div>
                          <span className="ders-kodu">{ders.kod}</span> {ders.ad}
                        </div>
                        <span className="rozet">{ders.akts} AKTS</span>
                      </li>
                    ))}
                  </ul>
                )}

                {plan && plan.ihlaller.length > 0 && (
                  <div className="uyari uyari-hata bolum-bosluk" role="alert">
                    <strong>✕ Planda kural ihlali var:</strong>
                    <ul className="ihlal-listesi">
                      {plan.ihlaller.map((ihlal, i) => (
                        <li key={`${ihlal.kuralNo}-${i}`}>
                          <strong>{ihlal.kuralNo}:</strong> {ihlal.mesaj}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="kart-alt-satir bolum-bosluk">
                  <span className="ikincil-metin">
                    Toplam: <strong>{toplamAkts} / {maxAkts} AKTS</strong>
                  </span>
                  <Link href={planBaglantisi} className="dugme">
                    Planı düzenle →
                  </Link>
                </div>
                <p className="alan-ipucu">
                  Onaylı bir planda ders değişikliği yapılırsa plan durumu yeniden <strong>İncelemede</strong> olur.
                </p>
              </section>
            </div>
          </div>
        </>
      )}
    </>
  );
}
