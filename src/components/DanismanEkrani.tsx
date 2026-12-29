"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  donemAdi,
  oneriKararBilgisi,
  planDurumBilgisi,
  tarihBicimle,
  type DersKaydiOzeti,
  type OgrenciOzeti,
  type OneriOzeti,
  type PlanDurumu,
  type PlanOzeti,
} from "@/lib/ui-bicim";

export type DanismanOzeti = {
  id: number;
  takmaAd: string;
};

export type DanismanPlani = PlanOzeti & {
  ogrenci: OgrenciOzeti;
};

type Props = {
  danismanlar: DanismanOzeti[];
  baslangicPlanlari: DanismanPlani[];
};

type DurumFiltresi = "TUMU" | PlanDurumu;

const EN_UZUN_YORUM = 500;

export function DanismanEkrani({ danismanlar, baslangicPlanlari }: Props) {
  const [planlar, setPlanlar] = useState<DanismanPlani[]>(baslangicPlanlari);
  const [seciliDanismanId, setSeciliDanismanId] = useState<number | null>(
    danismanlar[0]?.id ?? null,
  );
  const [durumFiltresi, setDurumFiltresi] = useState<DurumFiltresi>("TUMU");
  const [seciliPlanId, setSeciliPlanId] = useState<number | null>(
    baslangicPlanlari.find((p) => p.durum === "INCELEMEDE")?.id ??
      baslangicPlanlari[0]?.id ??
      null,
  );

  const [kayitlar, setKayitlar] = useState<DersKaydiOzeti[]>([]);
  const [oneriler, setOneriler] = useState<OneriOzeti[]>([]);
  const [detayYukleniyor, setDetayYukleniyor] = useState(
    Boolean(
      baslangicPlanlari.find((p) => p.durum === "INCELEMEDE")?.id ?? baslangicPlanlari[0]?.id,
    ),
  );

  const [yorum, setYorum] = useState("");
  const [yorumHatasi, setYorumHatasi] = useState<string | null>(null);
  const [kararSuruyor, setKararSuruyor] = useState(false);
  const [hataMesaji, setHataMesaji] = useState<string | null>(null);
  const [basariMesaji, setBasariMesaji] = useState<string | null>(null);

  const seciliPlan = useMemo(
    () => planlar.find((p) => p.id === seciliPlanId) ?? null,
    [planlar, seciliPlanId],
  );

  const filtrelenmisPlanlar = useMemo(() => {
    if (durumFiltresi === "TUMU") return planlar;
    return planlar.filter((p) => p.durum === durumFiltresi);
  }, [planlar, durumFiltresi]);

  const incelemedekiSayi = useMemo(
    () => planlar.filter((p) => p.durum === "INCELEMEDE").length,
    [planlar],
  );

  useEffect(() => {
    if (!seciliPlan) return;
    let iptal = false;

    void (async () => {
      try {
        const [ogrenciYanit, oneriYanit] = await Promise.all([
          fetch(`/api/ogrenciler/${seciliPlan.ogrenciId}`, { cache: "no-store" }),
          fetch(`/api/planlar/${seciliPlan.id}/oneriler`, { cache: "no-store" }),
        ]);

        if (!ogrenciYanit.ok) throw new Error("Öğrenci ders geçmişi yüklenemedi.");
        const ogrenciVeri = (await ogrenciYanit.json()) as { kayitlar?: DersKaydiOzeti[] };
        const oneriListesi = oneriYanit.ok ? ((await oneriYanit.json()) as OneriOzeti[]) : [];
        if (iptal) return;

        setKayitlar(ogrenciVeri.kayitlar ?? []);
        setOneriler(oneriListesi);
      } catch (hata) {
        if (iptal) return;
        setHataMesaji(hata instanceof Error ? hata.message : "Plan ayrıntıları yüklenemedi.");
      } finally {
        if (!iptal) setDetayYukleniyor(false);
      }
    })();

    return () => {
      iptal = true;
    };
  }, [seciliPlan]);

  function planSec(planId: number) {
    setDetayYukleniyor(true);
    setYorum("");
    setYorumHatasi(null);
    setHataMesaji(null);
    setBasariMesaji(null);
    setSeciliPlanId(planId);
  }

  async function kararGonder(karar: "ONAYLANDI" | "DUZELTME_ISTENDI") {
    if (!seciliPlan || !seciliDanismanId) return;
    setYorumHatasi(null);
    setHataMesaji(null);
    setBasariMesaji(null);

    const temizYorum = yorum.trim();
    if (karar === "DUZELTME_ISTENDI" && temizYorum.length === 0) {
      setYorumHatasi("Düzeltme istemek için yorum yazılmalıdır.");
      return;
    }
    if (temizYorum.length > EN_UZUN_YORUM) {
      setYorumHatasi(`Yorum en fazla ${EN_UZUN_YORUM} karakter olabilir.`);
      return;
    }

    setKararSuruyor(true);
    try {
      const yanit = await fetch(`/api/planlar/${seciliPlan.id}/degerlendirmeler`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-rol": "danisman" },
        body: JSON.stringify({
          danismanId: seciliDanismanId,
          karar,
          yorum: temizYorum || undefined,
        }),
      });
      const veri = (await yanit.json().catch(() => null)) as
        | (DanismanPlani & {
            hata?: string;
            detay?: { ihlaller?: Array<{ kuralNo: string; mesaj: string }> };
          })
        | null;

      if (!yanit.ok) {
        const ihlaller = veri?.detay?.ihlaller
          ?.map((i) => `${i.kuralNo}: ${i.mesaj}`)
          .join(" ");
        setHataMesaji(
          ihlaller
            ? `${veri?.hata ?? "İşlem reddedildi."} (${ihlaller})`
            : veri?.hata ?? "Değerlendirme kaydedilemedi.",
        );
        return;
      }

      if (veri) {
        setPlanlar((liste) =>
          liste.map((p) => (p.id === veri.id ? { ...p, ...veri } : p)),
        );
      }
      setYorum("");
      setBasariMesaji(
        karar === "ONAYLANDI"
          ? "Plan onaylandı. Öğrenci panosunda kararı ve yorumu görebilir."
          : "Düzeltme isteği yorumla birlikte kaydedildi. Öğrenci panosunda görebilir.",
      );
    } catch {
      setHataMesaji("Sunucuya bağlanılamadı. Lütfen yeniden deneyin.");
    } finally {
      setKararSuruyor(false);
    }
  }

  const gecilenler = kayitlar.filter((k) => k.durum === "GECTI");
  const kalinanlar = kayitlar.filter((k) => k.durum === "KALDI");
  const tumOneriDersleri = oneriler.flatMap((o) =>
    o.dersler.map((d) => ({ ...d, model: o.model, tarih: o.tarih })),
  );
  const incelemedeMi = seciliPlan?.durum === "INCELEMEDE";
  const onaylanabilirMi =
    Boolean(seciliPlan) &&
    incelemedeMi &&
    (seciliPlan?.dersler.length ?? 0) > 0 &&
    (seciliPlan?.ihlaller.length ?? 0) === 0;

  return (
    <>
      <div className="sayfa-baslik">
        <div>
          <h1>Danışman Değerlendirme Paneli</h1>
          <p>
            Öğrenci planlarını, kural sonuçlarını ve AI öneri geçmişini incele; onayla veya yorum
            yazarak düzeltme iste.
          </p>
        </div>

        <div className="ust-aksiyonlar">
          <div className="alan alan-satir-ici">
            <label htmlFor="danisman-sec">Örnek danışman</label>
            <select
              id="danisman-sec"
              className="girdi"
              value={seciliDanismanId ?? ""}
              onChange={(e) => setSeciliDanismanId(Number(e.target.value))}
            >
              {danismanlar.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.takmaAd} (Danışman)
                </option>
              ))}
            </select>
          </div>
          <span className="rozet rozet-bilgi">● {incelemedekiSayi} plan incelemede</span>
        </div>
      </div>

      <div className="uyari-not bolum-alt" role="note">
        Yalnızca danışman rolü onay veya düzeltme isteği gönderebilir (AC-15). Dersleri yalnızca
        öğrenci değiştirebilir (V-04).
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

      {planlar.length === 0 ? (
        <div className="kart">
          <p className="ikincil-metin">Henüz değerlendirilebilecek bir dönem planı bulunmuyor.</p>
        </div>
      ) : (
        <>
          {/* Mobil öğrenci/plan seçici */}
          <div className="kart mobilde-goster bolum-alt">
            <div className="alan">
              <label htmlFor="mobil-plan-sec">İncelenen öğrenci planı</label>
              <select
                id="mobil-plan-sec"
                className="girdi"
                value={seciliPlanId ?? ""}
                onChange={(e) => planSec(Number(e.target.value))}
              >
                {planlar.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.ogrenci.takmaAd} · {donemAdi(p.donem)} · {planDurumBilgisi(p.durum).etiket}
                    {p.ihlaller.length > 0 ? ` (${p.ihlaller.length} ihlal)` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="danisman-izgara">
            {/* Sol: Öğrenci plan kuyruğu (masaüstü) */}
            <aside className="kart masaustunde-goster" aria-labelledby="kuyruk-baslik">
              <div className="kart-baslik">
                <h2 id="kuyruk-baslik">Öğrenci Planları</h2>
                <span className="rozet">{filtrelenmisPlanlar.length}</span>
              </div>

              <div className="alan bolum-alt">
                <label htmlFor="durum-filtre">Durum filtresi</label>
                <select
                  id="durum-filtre"
                  className="girdi"
                  value={durumFiltresi}
                  onChange={(e) => setDurumFiltresi(e.target.value as DurumFiltresi)}
                >
                  <option value="TUMU">Tümü</option>
                  <option value="INCELEMEDE">İncelemede</option>
                  <option value="DUZELTME_ISTENDI">Düzeltme istendi</option>
                  <option value="ONAYLANDI">Onaylandı</option>
                  <option value="TASLAK">Taslak</option>
                </select>
              </div>

              {filtrelenmisPlanlar.length === 0 ? (
                <p className="ikincil-metin">Bu durumda plan bulunmuyor.</p>
              ) : (
                <ul className="liste">
                  {filtrelenmisPlanlar.map((p) => {
                    const db = planDurumBilgisi(p.durum);
                    const secili = p.id === seciliPlanId;
                    return (
                      <li key={p.id}>
                        <button
                          type="button"
                          className={`kuyruk-ogesi${secili ? " secili" : ""}`}
                          onClick={() => planSec(p.id)}
                          aria-pressed={secili}
                        >
                          <div className="kart-alt-satir">
                            <strong>{p.ogrenci.takmaAd}</strong>
                            <span className={db.sinif}>
                              {db.ikon} {db.etiket}
                            </span>
                          </div>
                          <div className="ikincil-metin">
                            {donemAdi(p.donem)} · {p.toplamAkts} / {p.donem.maxAkts} AKTS
                          </div>
                          <div
                            className={`alan-ipucu${
                              p.ihlaller.length > 0 ? " metin-hata kalin" : ""
                            }`}
                          >
                            {p.ihlaller.length > 0
                              ? `✕ ${p.ihlaller.length} kural ihlali`
                              : "✓ Kural ihlali yok"}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </aside>

            {/* Sağ: Seçili plan ayrıntıları */}
            {seciliPlan && (
              <div className="yigin">
                {/* Özet + ders geçmişi + plan dersleri */}
                <section className="kart" aria-labelledby="secili-ogrenci-baslik">
                  <div className="kart-baslik">
                    <div>
                      <h2 id="secili-ogrenci-baslik">
                        {seciliPlan.ogrenci.takmaAd} · {donemAdi(seciliPlan.donem)} Planı
                      </h2>
                      <div className="alan-ipucu">
                        Seviye: {seciliPlan.ogrenci.seviye}. yarıyıl · Hedef: “
                        {seciliPlan.ogrenci.hedef}”
                      </div>
                    </div>
                    <span className={planDurumBilgisi(seciliPlan.durum).sinif}>
                      {planDurumBilgisi(seciliPlan.durum).ikon}{" "}
                      {planDurumBilgisi(seciliPlan.durum).etiket}
                    </span>
                  </div>

                  <div className="izgara-2 bolum-alt">
                    <div>
                      <h3 className="alt-baslik">Ders Geçmişi</h3>
                      {detayYukleniyor ? (
                        <p className="ikincil-metin">Yükleniyor…</p>
                      ) : kayitlar.length === 0 ? (
                        <p className="ikincil-metin">Kayıtlı ders geçmişi yok.</p>
                      ) : (
                        <ul className="liste">
                          {gecilenler.map((k) => (
                            <li key={k.id} className="liste-satir liste-satir-basari">
                              <div>
                                <span className="ders-kodu">{k.ders.kod}</span> {k.ders.ad}
                              </div>
                              <span className="rozet rozet-basari">✓ Geçti</span>
                            </li>
                          ))}
                          {kalinanlar.map((k) => (
                            <li key={k.id} className="liste-satir liste-satir-hata">
                              <div>
                                <span className="ders-kodu">{k.ders.kod}</span> {k.ders.ad}
                              </div>
                              <span className="rozet rozet-hata">✕ Kaldı</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div>
                      <div className="kart-alt-satir" style={{ marginBottom: "0.45rem" }}>
                        <h3 className="alt-baslik" style={{ margin: 0 }}>
                          Plandaki Dersler ({seciliPlan.dersler.length})
                        </h3>
                        <span
                          className={`kalin${
                            seciliPlan.toplamAkts > seciliPlan.donem.maxAkts ? " metin-hata" : ""
                          }`}
                        >
                          {seciliPlan.toplamAkts} / {seciliPlan.donem.maxAkts} AKTS
                        </span>
                      </div>
                      {seciliPlan.dersler.length === 0 ? (
                        <p className="ikincil-metin">Planda henüz ders yok.</p>
                      ) : (
                        <ul className="liste">
                          {seciliPlan.dersler.map((d) => (
                            <li key={d.id} className="liste-satir">
                              <div>
                                <span className="ders-kodu">{d.kod}</span> {d.ad}
                              </div>
                              <span className="rozet">{d.akts} AKTS</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  {seciliPlan.ihlaller.length > 0 ? (
                    <div className="uyari uyari-hata" role="alert">
                      <strong>
                        ✕ Kural Motoru Engeli ({seciliPlan.ihlaller.length} ihlal):
                      </strong>
                      <ul className="ihlal-listesi">
                        {seciliPlan.ihlaller.map((ihlal, i) => (
                          <li key={`${ihlal.kuralNo}-${i}`}>
                            <strong>{ihlal.kuralNo}:</strong> {ihlal.mesaj}
                          </li>
                        ))}
                      </ul>
                      <div className="alan-ipucu" style={{ color: "inherit" }}>
                        İhlal varken plan onaylanamaz; sunucu da onay isteğini reddeder (AC-16).
                      </div>
                    </div>
                  ) : (
                    <div className="uyari uyari-basari" role="status">
                      ✓ Kural motoru denetimi temiz: onay için kural engeli bulunmuyor.
                    </div>
                  )}
                </section>

                {/* Salt okunur AI öneri geçmişi */}
                <section className="kart" aria-labelledby="danisman-oneri-baslik">
                  <div className="kart-baslik">
                    <h2 id="danisman-oneri-baslik">Öğrencinin AI Öneri Geçmişi (salt okunur)</h2>
                    <span className="rozet rozet-ai">✦ Yapay zekâ tavsiyesi</span>
                  </div>

                  {detayYukleniyor ? (
                    <p className="ikincil-metin">Öneri geçmişi yükleniyor…</p>
                  ) : tumOneriDersleri.length === 0 ? (
                    <p className="ikincil-metin">
                      Bu plan için henüz kaydedilmiş bir AI önerisi bulunmuyor.
                    </p>
                  ) : (
                    <ul className="liste">
                      {tumOneriDersleri.map((d) => {
                        const kb = oneriKararBilgisi(d.karar);
                        return (
                          <li
                            key={d.id}
                            className={`liste-satir${
                              d.ihlaller.length > 0 ? " liste-satir-hata" : ""
                            }`}
                          >
                            <div className="ders-satir-bilgi">
                              <div className="ders-satir-ust">
                                <span className="ders-kodu">{d.onerilenKod}</span>
                                {d.secilenDers && (
                                  <span className="ikincil-metin">
                                    → Seçilen: <strong>{d.secilenDers.kod}</strong>
                                  </span>
                                )}
                                <span className="alan-ipucu" style={{ marginTop: 0 }}>
                                  <code>{d.model}</code>
                                </span>
                                {d.ihlaller.length > 0 ? (
                                  <span className="rozet rozet-hata">
                                    ✕ {d.ihlaller.map((i) => i.kuralNo).join(", ")}
                                  </span>
                                ) : (
                                  <span className="rozet rozet-basari">✓ Uygun</span>
                                )}
                              </div>
                              <div className="ikincil-metin">{d.gerekce}</div>
                            </div>
                            <span className={kb.sinif}>
                              {kb.ikon} {kb.etiket}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>

                {/* Değerlendirme karar formu + tarihçe */}
                <section className="kart" aria-labelledby="degerlendirme-baslik">
                  <div className="kart-baslik">
                    <h2 id="degerlendirme-baslik">Değerlendirme Kararı</h2>
                    <span className="rozet">FR-10</span>
                  </div>

                  <div className="form-yigin">
                    <div className="alan">
                      <label htmlFor="danisman-yorum">
                        Danışman yorumu (düzeltme isteğinde zorunlu, onayda isteğe bağlı)
                      </label>
                      <textarea
                        id="danisman-yorum"
                        rows={3}
                        maxLength={EN_UZUN_YORUM}
                        className={`girdi${yorumHatasi ? " girdi-hata" : ""}`}
                        placeholder="Öğrenciye iletilecek geri bildirimi yazın…"
                        value={yorum}
                        onChange={(e) => {
                          setYorum(e.target.value);
                          setYorumHatasi(null);
                        }}
                        disabled={!incelemedeMi || kararSuruyor}
                        aria-invalid={Boolean(yorumHatasi)}
                        aria-describedby={yorumHatasi ? "yorum-hata" : undefined}
                      />
                      <div className="alan-alt-satir">
                        <span className="alan-ipucu">
                          Düzeltme isterken yorum boş bırakılırsa istek reddedilir (AC-14).
                        </span>
                        <span className="alan-ipucu">
                          {yorum.trim().length} / {EN_UZUN_YORUM}
                        </span>
                      </div>
                      {yorumHatasi && (
                        <div id="yorum-hata" className="alan-hata" role="alert">
                          ✕ {yorumHatasi}
                        </div>
                      )}
                    </div>

                    <div className="uyari-not" role="note">
                      Bu onay örnek uygulama içinde geçerlidir, resmî ders kaydı onayı değildir.
                    </div>

                    <div className="kart-alt-satir">
                      <span className="ikincil-metin">
                        {!incelemedeMi
                          ? "Yalnızca İncelemede durumundaki planlar değerlendirilebilir."
                          : !onaylanabilirMi
                            ? "Kural ihlali veya boş plan nedeniyle Onayla kapalıdır (AC-16)."
                            : "Plan onaylanabilir veya yorumla düzeltme istenebilir."}
                      </span>
                      <div className="dugme-grubu">
                        <button
                          type="button"
                          className="dugme dugme-uyari"
                          disabled={!incelemedeMi || kararSuruyor || !seciliDanismanId}
                          onClick={() => void kararGonder("DUZELTME_ISTENDI")}
                        >
                          ▲ Düzeltme iste
                        </button>
                        <button
                          type="button"
                          className="dugme dugme-basari"
                          disabled={!onaylanabilirMi || kararSuruyor || !seciliDanismanId}
                          onClick={() => void kararGonder("ONAYLANDI")}
                        >
                          ✓ Onayla
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="bolum-bosluk">
                    <div className="kart-alt-satir" style={{ marginBottom: "0.45rem" }}>
                      <h3 className="alt-baslik" style={{ margin: 0 }}>
                        Değerlendirme Geçmişi (silinmez)
                      </h3>
                      <Link
                        href={`/?ogrenci=${seciliPlan.ogrenciId}`}
                        className="dugme dugme-kucuk"
                      >
                        Öğrenci panosunda gör →
                      </Link>
                    </div>

                    {seciliPlan.degerlendirmeler.length === 0 ? (
                      <p className="ikincil-metin">Bu plan için henüz değerlendirme kaydı yok.</p>
                    ) : (
                      <ul className="liste">
                        {seciliPlan.degerlendirmeler.map((deg) => {
                          const kb = planDurumBilgisi(deg.karar);
                          return (
                            <li key={deg.id} className="liste-satir">
                              <div>
                                <strong>{deg.danisman.takmaAd}</strong> ·{" "}
                                <span className="ikincil-metin">{tarihBicimle(deg.tarih)}</span>
                                <div className="ikincil-metin">
                                  {deg.yorum ? `“${deg.yorum}”` : "Yorum bırakılmadı."}
                                </div>
                              </div>
                              <span className={kb.sinif}>
                                {kb.ikon} {kb.etiket}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </section>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
