"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { onceMi, planiDenetle } from "@/lib/kurallar/motor";
import {
  donemAdi,
  planDurumBilgisi,
  SECILI_DONEM_ANAHTARI,
  SECILI_OGRENCI_ANAHTARI,
  tarihBicimle,
  type DersKaydiOzeti,
  type DersOzeti,
  type DonemOzeti,
  type OgrenciOzeti,
  type PlanOzeti,
} from "@/lib/ui-bicim";

type Props = {
  ogrenciler: OgrenciOzeti[];
  donemler: DonemOzeti[];
  dersler: DersOzeti[];
  baslangicOgrenciId: number | null;
  baslangicDonemId: number | null;
};

type Filtre = "TUMU" | "ALINABILIR" | "PLANDA" | "EKSIK_ON_KOSUL" | "GECILDI";

export function DersSecimiEkrani({
  ogrenciler,
  donemler,
  dersler,
  baslangicOgrenciId,
  baslangicDonemId,
}: Props) {
  const [seciliOgrenciId, setSeciliOgrenciId] = useState<number | null>(
    baslangicOgrenciId ?? ogrenciler[0]?.id ?? null,
  );
  const [seciliDonemId, setSeciliDonemId] = useState<number | null>(
    baslangicDonemId ?? donemler.at(-1)?.id ?? null,
  );
  const [kayitlar, setKayitlar] = useState<DersKaydiOzeti[]>([]);
  const [kayitliPlan, setKayitliPlan] = useState<PlanOzeti | null>(null);
  const [seciliDersIds, setSeciliDersIds] = useState<number[]>([]);
  const [arama, setArama] = useState("");
  const [filtre, setFiltre] = useState<Filtre>("TUMU");
  const [mobilSekme, setMobilSekme] = useState<"KATALOG" | "PLAN">("KATALOG");

  const [yukleniyor, setYukleniyor] = useState(
    Boolean((baslangicOgrenciId ?? ogrenciler[0]?.id) && (baslangicDonemId ?? donemler.at(-1)?.id)),
  );
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [hataMesaji, setHataMesaji] = useState<string | null>(null);
  const [basariMesaji, setBasariMesaji] = useState<string | null>(null);

  useEffect(() => {
    if (!seciliOgrenciId || !seciliDonemId) return;
    let iptal = false;

    try {
      window.localStorage.setItem(SECILI_OGRENCI_ANAHTARI, String(seciliOgrenciId));
      window.localStorage.setItem(SECILI_DONEM_ANAHTARI, String(seciliDonemId));
    } catch {
      // Depolama yoksa yok say.
    }
    const url = new URL(window.location.href);
    url.searchParams.set("ogrenci", String(seciliOgrenciId));
    url.searchParams.set("donem", String(seciliDonemId));
    window.history.replaceState(null, "", url.toString());

    void (async () => {
      try {
        const [ogrenciYanit, planYanit] = await Promise.all([
          fetch(`/api/ogrenciler/${seciliOgrenciId}`, { cache: "no-store" }),
          fetch(`/api/planlar?ogrenciId=${seciliOgrenciId}&donemId=${seciliDonemId}`, {
            cache: "no-store",
          }),
        ]);
        if (!ogrenciYanit.ok) throw new Error("Öğrenci ders geçmişi yüklenemedi.");
        if (!planYanit.ok) throw new Error("Dönem planı yüklenemedi.");

        const ogrenciVeri = (await ogrenciYanit.json()) as { kayitlar: DersKaydiOzeti[] };
        const planlar = (await planYanit.json()) as PlanOzeti[];
        if (iptal) return;

        const mevcut = planlar[0] ?? null;
        setKayitlar(ogrenciVeri.kayitlar ?? []);
        setKayitliPlan(mevcut);
        setSeciliDersIds(mevcut ? mevcut.dersler.map((d) => d.id) : []);
        setHataMesaji(null);
      } catch (hata) {
        if (iptal) return;
        setHataMesaji(hata instanceof Error ? hata.message : "Veriler yüklenemedi.");
      } finally {
        if (!iptal) setYukleniyor(false);
      }
    })();

    return () => {
      iptal = true;
    };
  }, [seciliOgrenciId, seciliDonemId]);

  function ogrenciDegistir(yeniId: number) {
    setYukleniyor(true);
    setHataMesaji(null);
    setBasariMesaji(null);
    setSeciliOgrenciId(yeniId);
  }

  function donemDegistir(yeniId: number) {
    setYukleniyor(true);
    setHataMesaji(null);
    setBasariMesaji(null);
    setSeciliDonemId(yeniId);
  }

  const seciliDonem = useMemo(
    () => donemler.find((d) => d.id === seciliDonemId) ?? null,
    [donemler, seciliDonemId],
  );

  const gecilenKodlar = useMemo(() => {
    if (!seciliDonem) return new Set<string>();
    return new Set(
      kayitlar
        .filter((k) => k.durum === "GECTI" && onceMi(k.donem, seciliDonem))
        .map((k) => k.ders.kod),
    );
  }, [kayitlar, seciliDonem]);

  const kalinanKodlar = useMemo(
    () => new Set(kayitlar.filter((k) => k.durum === "KALDI").map((k) => k.ders.kod)),
    [kayitlar],
  );

  const seciliIdSet = useMemo(() => new Set(seciliDersIds), [seciliDersIds]);

  const seciliDersler = useMemo(
    () =>
      dersler
        .filter((d) => seciliIdSet.has(d.id))
        .sort((a, b) => (a.kod < b.kod ? -1 : a.kod > b.kod ? 1 : 0)),
    [dersler, seciliIdSet],
  );

  const toplamAkts = useMemo(
    () => seciliDersler.reduce((toplam, ders) => toplam + ders.akts, 0),
    [seciliDersler],
  );

  const ihlaller = useMemo(() => {
    if (!seciliDonem) return [];
    return planiDenetle({
      donem: seciliDonem,
      dersler: seciliDersler.map((d) => ({
        kod: d.kod,
        akts: d.akts,
        onKosullar: d.onKosullar.map((o) => o.kod),
      })),
      gecmis: kayitlar.map((k) => ({
        dersKodu: k.ders.kod,
        durum: k.durum,
        donem: k.donem,
      })),
    });
  }, [seciliDonem, seciliDersler, kayitlar]);

  const kaydedilmemisDegisiklikVar = useMemo(() => {
    const kayitliIds = (kayitliPlan?.dersler.map((d) => d.id) ?? []).slice().sort((a, b) => a - b);
    const guncelIds = seciliDersIds.slice().sort((a, b) => a - b);
    if (kayitliIds.length !== guncelIds.length) return true;
    return kayitliIds.some((id, i) => id !== guncelIds[i]);
  }, [kayitliPlan, seciliDersIds]);

  const filtrelenmisKatalog = useMemo(() => {
    const sorgu = arama.trim().toLocaleLowerCase("tr-TR");
    return dersler.filter((ders) => {
      if (sorgu) {
        const eslesti =
          ders.kod.toLocaleLowerCase("tr-TR").includes(sorgu) ||
          ders.ad.toLocaleLowerCase("tr-TR").includes(sorgu);
        if (!eslesti) return false;
      }

      const planda = seciliIdSet.has(ders.id);
      const gecildi = gecilenKodlar.has(ders.kod);
      const eksikOnKosul = ders.onKosullar.some((o) => !gecilenKodlar.has(o.kod));

      if (filtre === "PLANDA") return planda;
      if (filtre === "GECILDI") return gecildi;
      if (filtre === "EKSIK_ON_KOSUL") return eksikOnKosul;
      if (filtre === "ALINABILIR") return !planda && !gecildi && !eksikOnKosul;
      return true;
    });
  }, [dersler, arama, filtre, seciliIdSet, gecilenKodlar]);

  function dersEkle(dersId: number) {
    setHataMesaji(null);
    setBasariMesaji(null);
    setSeciliDersIds((liste) => (liste.includes(dersId) ? liste : [...liste, dersId]));
  }

  function dersCikar(dersId: number) {
    setHataMesaji(null);
    setBasariMesaji(null);
    setSeciliDersIds((liste) => liste.filter((id) => id !== dersId));
  }

  async function planiKaydet(incelemeyeGonder: boolean) {
    if (!seciliOgrenciId || !seciliDonemId) return;
    setHataMesaji(null);
    setBasariMesaji(null);

    if (incelemeyeGonder && seciliDersIds.length === 0) {
      setHataMesaji("İncelemeye göndermek için planda en az bir ders olmalıdır.");
      return;
    }

    if (incelemeyeGonder) setGonderiliyor(true);
    else setKaydediliyor(true);

    try {
      let hedefPlan = kayitliPlan;
      if (!hedefPlan) {
        const olusturYanit = await fetch("/api/planlar", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-rol": "ogrenci" },
          body: JSON.stringify({
            ogrenciId: seciliOgrenciId,
            donemId: seciliDonemId,
            dersIds: seciliDersIds,
          }),
        });
        const olusturVeri = (await olusturYanit.json()) as PlanOzeti & { hata?: string };
        if (!olusturYanit.ok) {
          throw new Error(olusturVeri.hata ?? "Plan oluşturulamadı.");
        }
        hedefPlan = olusturVeri;

        if (incelemeyeGonder) {
          const gonderYanit = await fetch(`/api/planlar/${hedefPlan.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", "x-rol": "ogrenci" },
            body: JSON.stringify({ durum: "INCELEMEDE" }),
          });
          const gonderVeri = (await gonderYanit.json()) as PlanOzeti & { hata?: string };
          if (!gonderYanit.ok) {
            setKayitliPlan(hedefPlan);
            setSeciliDersIds(hedefPlan.dersler.map((d) => d.id));
            throw new Error(gonderVeri.hata ?? "Plan kaydedildi ancak incelemeye gönderilemedi.");
          }
          hedefPlan = gonderVeri;
        }
      } else {
        const govde: { dersIds: number[]; durum?: "INCELEMEDE" } = { dersIds: seciliDersIds };
        if (incelemeyeGonder && hedefPlan.durum !== "ONAYLANDI") {
          govde.durum = "INCELEMEDE";
        }
        const guncelleYanit = await fetch(`/api/planlar/${hedefPlan.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", "x-rol": "ogrenci" },
          body: JSON.stringify(govde),
        });
        const guncelleVeri = (await guncelleYanit.json()) as PlanOzeti & { hata?: string };
        if (!guncelleYanit.ok) {
          throw new Error(guncelleVeri.hata ?? "Plan güncellenemedi.");
        }
        hedefPlan = guncelleVeri;
      }

      setKayitliPlan(hedefPlan);
      setSeciliDersIds(hedefPlan.dersler.map((d) => d.id));
      setBasariMesaji(
        incelemeyeGonder
          ? "Plan kaydedildi ve danışman incelemesine gönderildi."
          : "Plan kaydedildi. Sayfayı yenilediğinizde seçtiğiniz dersler geri gelir.",
      );
    } catch (hata) {
      setHataMesaji(hata instanceof Error ? hata.message : "Kaydetme sırasında hata oluştu.");
    } finally {
      setKaydediliyor(false);
      setGonderiliyor(false);
    }
  }

  const maxAkts = seciliDonem?.maxAkts ?? 30;
  const aktsYuzdesi = Math.min(100, maxAkts > 0 ? Math.round((toplamAkts / maxAkts) * 100) : 0);
  const aktsAsildi = toplamAkts > maxAkts;
  const durum = planDurumBilgisi(kayitliPlan?.durum ?? null);

  return (
    <>
      <div className="sayfa-baslik">
        <div>
          <h1>Ders Seçimi ve Dönem Planı</h1>
          <p>Katalogdan ders ekleyip çıkar; deterministik kural motoru ihlalleri AI olmadan anında gösterir.</p>
        </div>
        <div className="ust-aksiyonlar">
          <div className="alan alan-satir-ici">
            <label htmlFor="plan-ogrenci-sec">Öğrenci</label>
            <select
              id="plan-ogrenci-sec"
              className="girdi"
              value={seciliOgrenciId ?? ""}
              onChange={(e) => ogrenciDegistir(Number(e.target.value))}
            >
              {ogrenciler.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.takmaAd}
                </option>
              ))}
            </select>
          </div>

          <div className="alan alan-satir-ici">
            <label htmlFor="plan-donem-sec">Dönem</label>
            <select
              id="plan-donem-sec"
              className="girdi"
              value={seciliDonemId ?? ""}
              onChange={(e) => donemDegistir(Number(e.target.value))}
            >
              {donemler.map((d) => (
                <option key={d.id} value={d.id}>
                  {donemAdi(d)} (en fazla {d.maxAkts} AKTS)
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Mobil özet + sekme geçişi */}
      <div className="mobil-plan-ozet">
        <div className={`uyari ${aktsAsildi ? "uyari-hata" : ihlaller.length > 0 ? "uyari-uyari" : "uyari-basari"}`}>
          <div className="kart-alt-satir">
            <strong>
              {aktsAsildi ? "✕" : ihlaller.length > 0 ? "▲" : "✓"} {toplamAkts} / {maxAkts} AKTS
            </strong>
            <span className={durum.sinif}>
              {durum.ikon} {durum.etiket}
            </span>
          </div>
          <div className="ilerleme-cubuk" style={{ marginTop: "0.45rem" }}>
            <div
              className={`ilerleme-dolgu${aktsAsildi ? " asim" : ""}`}
              style={{ width: `${aktsYuzdesi}%` }}
            />
          </div>
          {ihlaller.length > 0 && (
            <div className="ikincil-metin" style={{ marginTop: "0.35rem", color: "inherit" }}>
              {ihlaller.length} kural ihlali var — ayrıntılar “Planım” sekmesinde.
            </div>
          )}
        </div>

        <div className="sekme-cubuk" role="tablist" aria-label="Görünüm seçimi">
          <button
            type="button"
            role="tab"
            aria-selected={mobilSekme === "KATALOG"}
            className={`sekme-dugme${mobilSekme === "KATALOG" ? " aktif" : ""}`}
            onClick={() => setMobilSekme("KATALOG")}
          >
            Katalog ({filtrelenmisKatalog.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobilSekme === "PLAN"}
            className={`sekme-dugme${mobilSekme === "PLAN" ? " aktif" : ""}`}
            onClick={() => setMobilSekme("PLAN")}
          >
            Planım ({seciliDersler.length})
          </button>
        </div>
      </div>

      {hataMesaji && (
        <div className="uyari uyari-hata bolum-alt" role="alert">
          ✕ {hataMesaji}
        </div>
      )}
      {basariMesaji && (
        <div className="uyari uyari-basari bolum-alt" role="status">
          ✓ {basariMesaji}
        </div>
      )}

      <div className="plan-izgara">
        {/* Sol: Ders kataloğu */}
        <section
          className={`kart${mobilSekme === "PLAN" ? " mobilde-gizli" : ""}`}
          aria-labelledby="katalog-secim-baslik"
        >
          <div className="kart-baslik">
            <h2 id="katalog-secim-baslik">Ders Kataloğu ({filtrelenmisKatalog.length})</h2>
            <span className="rozet">Salt okunur</span>
          </div>

          <div className="form-iki-sutun bolum-alt">
            <div className="alan">
              <label htmlFor="ders-arama">Ders ara (kod veya ad)</label>
              <input
                id="ders-arama"
                type="search"
                className="girdi"
                placeholder="Örn: ORN202 veya Algoritma"
                value={arama}
                onChange={(e) => setArama(e.target.value)}
              />
            </div>
            <div className="alan">
              <label htmlFor="ders-filtre">Uygunluk filtresi</label>
              <select
                id="ders-filtre"
                className="girdi"
                value={filtre}
                onChange={(e) => setFiltre(e.target.value as Filtre)}
              >
                <option value="TUMU">Tümü</option>
                <option value="ALINABILIR">Alınabilir</option>
                <option value="PLANDA">Planda</option>
                <option value="EKSIK_ON_KOSUL">Ön koşul eksik</option>
                <option value="GECILDI">Geçildi</option>
              </select>
            </div>
          </div>

          {yukleniyor ? (
            <p className="ikincil-metin">Katalog ve öğrenci geçmişi yükleniyor…</p>
          ) : filtrelenmisKatalog.length === 0 ? (
            <p className="ikincil-metin">Arama veya filtreye uyan ders bulunamadı.</p>
          ) : (
            <ul className="liste">
              {filtrelenmisKatalog.map((ders) => {
                const planda = seciliIdSet.has(ders.id);
                const gecildi = gecilenKodlar.has(ders.kod);
                const kalindi = kalinanKodlar.has(ders.kod);
                const eksikOnKosullar = ders.onKosullar.filter((o) => !gecilenKodlar.has(o.kod));

                let rozetSinif = "rozet rozet-basari";
                let rozetMetni = "✓ Alınabilir";
                if (planda) {
                  rozetSinif = "rozet rozet-bilgi";
                  rozetMetni = kalindi ? "● Planda (tekrar)" : "● Planda";
                } else if (gecildi) {
                  rozetSinif = "rozet rozet-uyari";
                  rozetMetni = "▲ Geçildi (K-03)";
                } else if (eksikOnKosullar.length > 0) {
                  rozetSinif = "rozet rozet-hata";
                  rozetMetni = "✕ Ön koşul eksik";
                }

                return (
                  <li
                    key={ders.id}
                    className={`liste-satir${
                      planda && (eksikOnKosullar.length > 0 || gecildi)
                        ? " liste-satir-hata"
                        : ""
                    }`}
                  >
                    <div className="ders-satir-bilgi">
                      <div className="ders-satir-ust">
                        <span className="ders-kodu">{ders.kod}</span>
                        <strong>{ders.ad}</strong>
                        <span className="rozet">{ders.akts} AKTS</span>
                        <span className={rozetSinif}>{rozetMetni}</span>
                      </div>
                      <div className="ikincil-metin">
                        Ön koşul:{" "}
                        {ders.onKosullar.length === 0
                          ? "Yok"
                          : ders.onKosullar
                              .map((o) => `${o.kod} ${gecilenKodlar.has(o.kod) ? "✓" : "✕"}`)
                              .join(", ")}
                        {kalindi && !gecildi ? " · Kalınan ders, tekrar alınabilir." : ""}
                      </div>
                    </div>

                    {planda ? (
                      <button
                        type="button"
                        className="dugme dugme-hata dugme-kucuk"
                        onClick={() => dersCikar(ders.id)}
                      >
                        Çıkar
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="dugme dugme-ana dugme-kucuk"
                        onClick={() => dersEkle(ders.id)}
                      >
                        + Ekle
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <p className="alan-ipucu bolum-bosluk">
            İhlal oluşturan dersler de taslağa eklenebilir; kural motoru sağ panelde uyarır ve ihlal varken plan onaylanamaz.
          </p>
        </section>

        {/* Sağ: Seçili plan ve kural motoru denetimi */}
        <div className={`yigin${mobilSekme === "KATALOG" ? " mobilde-gizli" : ""}`}>
          <section className="kart" aria-labelledby="secili-plan-baslik">
            <div className="kart-baslik">
              <div>
                <h2 id="secili-plan-baslik">
                  Seçili Plan {seciliDonem ? `(${donemAdi(seciliDonem)})` : ""}
                </h2>
                {kayitliPlan && (
                  <div className="alan-ipucu">
                    Son kayıt: {tarihBicimle(kayitliPlan.guncellenme)}
                  </div>
                )}
              </div>
              <span className={durum.sinif}>
                {durum.ikon} {durum.etiket}
              </span>
            </div>

            <div className="bolum-alt">
              <div className="kart-alt-satir" style={{ marginBottom: "0.35rem" }}>
                <span className={aktsAsildi ? "metin-hata kalin" : "kalin"}>
                  {aktsAsildi ? "✕" : "●"} Toplam: {toplamAkts} / {maxAkts} AKTS
                </span>
                <span className="alan-ipucu">
                  {aktsAsildi ? "Sınır aşıldı (K-02)" : `Kalan: ${maxAkts - toplamAkts} AKTS`}
                </span>
              </div>
              <div
                className="ilerleme-cubuk"
                role="progressbar"
                aria-valuenow={toplamAkts}
                aria-valuemin={0}
                aria-valuemax={maxAkts}
                aria-label="AKTS doluluk oranı"
              >
                <div
                  className={`ilerleme-dolgu${aktsAsildi ? " asim" : ""}`}
                  style={{ width: `${aktsYuzdesi}%` }}
                />
              </div>
            </div>

            {kayitliPlan?.durum === "ONAYLANDI" && kaydedilmemisDegisiklikVar && (
              <div className="uyari uyari-uyari bolum-alt">
                ▲ Bu plan onaylıydı. Değişikliği kaydettiğinizde durumu otomatik olarak{" "}
                <strong>İncelemede</strong> olacaktır (AC-17).
              </div>
            )}

            {kaydedilmemisDegisiklikVar && (
              <div className="alan-ipucu bolum-alt">
                ● Kaydedilmemiş değişiklikleriniz var.
              </div>
            )}

            {seciliDersler.length === 0 ? (
              <p className="ikincil-metin">Planda henüz ders yok. Katalogdan ders ekleyin.</p>
            ) : (
              <ul className="liste bolum-alt">
                {seciliDersler.map((ders) => {
                  const dersIhlali = ihlaller.some(
                    (i) => i.kuralNo !== "K-02" && i.dersKodlari.includes(ders.kod),
                  );
                  return (
                    <li
                      key={ders.id}
                      className={`liste-satir${dersIhlali ? " liste-satir-hata" : ""}`}
                    >
                      <div>
                        <span className="ders-kodu">{ders.kod}</span> {ders.ad}{" "}
                        <span className="ikincil-metin">({ders.akts} AKTS)</span>
                      </div>
                      <button
                        type="button"
                        className="dugme dugme-hata dugme-kucuk"
                        onClick={() => dersCikar(ders.id)}
                        aria-label={`${ders.kod} ${ders.ad} dersini plandan çıkar`}
                      >
                        Çıkar
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Deterministik kural motoru kutusu */}
            {ihlaller.length > 0 ? (
              <div className="uyari uyari-hata bolum-alt" role="alert">
                <strong>✕ Kural Motoru Denetimi: {ihlaller.length} ihlal bulundu</strong>
                <ul className="ihlal-listesi">
                  {ihlaller.map((ihlal, index) => (
                    <li key={`${ihlal.kuralNo}-${index}`}>
                      <strong>{ihlal.kuralNo}:</strong> {ihlal.mesaj}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="uyari uyari-basari bolum-alt" role="status">
                ✓ Kural motoru denetimi temiz: ön koşul, AKTS sınırı ve tekrar ihlali yok.
              </div>
            )}

            <div className="dugme-grubu dugme-grubu-iki">
              <button
                type="button"
                className="dugme dugme-ana"
                onClick={() => void planiKaydet(false)}
                disabled={kaydediliyor || gonderiliyor || yukleniyor}
              >
                {kaydediliyor ? "Kaydediliyor…" : "Planı kaydet"}
              </button>
              <button
                type="button"
                className="dugme"
                onClick={() => void planiKaydet(true)}
                disabled={kaydediliyor || gonderiliyor || yukleniyor || seciliDersIds.length === 0}
              >
                {gonderiliyor ? "Gönderiliyor…" : "İncelemeye gönder"}
              </button>
            </div>
            <p className="alan-ipucu bolum-bosluk">
              İhlal varken de taslak kaydedilebilir ve gönderilebilir; ancak danışman ihlal kalkana kadar planı onaylayamaz.
            </p>
          </section>

          <section className="kart">
            <div className="kart-baslik">
              <h2>Hızlı Destek</h2>
              <span className="rozet">FR-06</span>
            </div>
            <div className="kart-alt-satir">
              <span className="ikincil-metin">
                Hedefine uygun gerekçeli ders önerileri görmek ister misin?
              </span>
              <Link
                href={seciliOgrenciId ? `/oneriler?ogrenci=${seciliOgrenciId}` : "/oneriler"}
                className="dugme dugme-kucuk"
              >
                AI Önerileri →
              </Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
