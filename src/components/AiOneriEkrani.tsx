"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  dayanakEtiketi,
  donemAdi,
  oneriKararBilgisi,
  SECILI_DONEM_ANAHTARI,
  SECILI_OGRENCI_ANAHTARI,
  tarihBicimle,
  type DersOzeti,
  type DonemOzeti,
  type OgrenciOzeti,
  type OneriDersiOzeti,
  type OneriOzeti,
  type PlanOzeti,
} from "@/lib/ui-bicim";

type Props = {
  ogrenciler: OgrenciOzeti[];
  donemler: DonemOzeti[];
  dersler: DersOzeti[];
  baslangicOgrenciId: number | null;
  baslangicDonemId: number | null;
};

const TAVSIYE_METNI =
  "Yapay zekâ tavsiyesi. Resmî akademik danışmanlık kararının yerine geçmez. Son kararı siz verirsiniz.";

export function AiOneriEkrani({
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

  const [plan, setPlan] = useState<PlanOzeti | null>(null);
  const [oneriler, setOneriler] = useState<OneriOzeti[]>([]);
  const [yukleniyor, setYukleniyor] = useState(
    Boolean((baslangicOgrenciId ?? ogrenciler[0]?.id) && (baslangicDonemId ?? donemler.at(-1)?.id)),
  );
  const [istekSuruyor, setIstekSuruyor] = useState(false);
  const [kararSuruyorId, setKararSuruyorId] = useState<number | null>(null);
  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null);
  const [secilenAlternatifId, setSecilenAlternatifId] = useState<number | "">("");

  const [hataMesaji, setHataMesaji] = useState<string | null>(null);
  const [bilgiMesaji, setBilgiMesaji] = useState<string | null>(null);
  const [kartHatalari, setKartHatalari] = useState<Record<number, string>>({});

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
        const planYanit = await fetch(
          `/api/planlar?ogrenciId=${seciliOgrenciId}&donemId=${seciliDonemId}`,
          { cache: "no-store" },
        );
        if (!planYanit.ok) throw new Error("Dönem planı yüklenemedi.");
        const planlar = (await planYanit.json()) as PlanOzeti[];
        const mevcutPlan = planlar[0] ?? null;

        let oneriListesi: OneriOzeti[] = [];
        if (mevcutPlan) {
          const oneriYanit = await fetch(`/api/planlar/${mevcutPlan.id}/oneriler`, {
            cache: "no-store",
          });
          if (!oneriYanit.ok) throw new Error("Öneri geçmişi yüklenemedi.");
          oneriListesi = (await oneriYanit.json()) as OneriOzeti[];
        }
        if (iptal) return;

        setPlan(mevcutPlan);
        setOneriler(oneriListesi);
        setHataMesaji(null);
      } catch (hata) {
        if (iptal) return;
        setHataMesaji(hata instanceof Error ? hata.message : "Bilgiler yüklenemedi.");
      } finally {
        if (!iptal) setYukleniyor(false);
      }
    })();

    return () => {
      iptal = true;
    };
  }, [seciliOgrenciId, seciliDonemId]);

  function secimDegisti(yeniOgrenciId: number | null, yeniDonemId: number | null) {
    setYukleniyor(true);
    setHataMesaji(null);
    setBilgiMesaji(null);
    setKartHatalari({});
    setDuzenlenenId(null);
    setSecilenAlternatifId("");
    setSeciliOgrenciId(yeniOgrenciId);
    setSeciliDonemId(yeniDonemId);
  }

  async function yeniOneriAl() {
    if (!plan) return;
    setIstekSuruyor(true);
    setHataMesaji(null);
    setBilgiMesaji(null);

    try {
      const yanit = await fetch(`/api/planlar/${plan.id}/oneriler`, {
        method: "POST",
        headers: { "x-rol": "ogrenci" },
      });
      const veri = (await yanit.json().catch(() => null)) as {
        oneri?: OneriOzeti | null;
        mesaj?: string | null;
        hata?: string;
      } | null;

      if (!yanit.ok) {
        setHataMesaji(
          veri?.hata ?? "Öneri servisine şu anda ulaşılamıyor. Planınızı elle kurmaya devam edebilirsiniz.",
        );
        return;
      }

      if (veri?.oneri) {
        setOneriler((liste) => [veri.oneri as OneriOzeti, ...liste]);
        setBilgiMesaji(
          veri.mesaj ?? "Yeni yapay zekâ önerisi alındı ve kural motoru denetiminden geçirildi.",
        );
      } else {
        setBilgiMesaji(veri?.mesaj ?? "Bu dönem için eklenebilecek ders bulunmuyor.");
      }
    } catch {
      setHataMesaji(
        "Öneri servisine şu anda ulaşılamıyor. Planınızı elle kurmaya devam edebilirsiniz.",
      );
    } finally {
      setIstekSuruyor(false);
    }
  }

  async function kararVer(
    oneriDersi: OneriDersiOzeti,
    karar: "KABUL" | "DUZENLENDI" | "RED",
    secilenDersId?: number,
  ) {
    setKararSuruyorId(oneriDersi.id);
    setBilgiMesaji(null);
    setKartHatalari((onceki) => {
      const kopya = { ...onceki };
      delete kopya[oneriDersi.id];
      return kopya;
    });

    try {
      const govde =
        karar === "DUZENLENDI" ? { karar, secilenDersId } : { karar };
      const yanit = await fetch(`/api/oneri-dersleri/${oneriDersi.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-rol": "ogrenci" },
        body: JSON.stringify(govde),
      });
      const veri = (await yanit.json().catch(() => null)) as {
        plan?: PlanOzeti;
        oneriler?: OneriOzeti[];
        hata?: string;
        detay?: { ihlaller?: Array<{ kuralNo: string; mesaj: string }> };
      } | null;

      if (!yanit.ok) {
        const ihlalMetni = veri?.detay?.ihlaller?.map((i) => `${i.kuralNo}: ${i.mesaj}`).join(" ");
        setKartHatalari((onceki) => ({
          ...onceki,
          [oneriDersi.id]: ihlalMetni
            ? `${veri?.hata ?? "İşlem reddedildi."} (${ihlalMetni})`
            : veri?.hata ?? "Karar kaydedilemedi.",
        }));
        return;
      }

      if (veri?.plan) setPlan(veri.plan);
      if (veri?.oneriler) setOneriler(veri.oneriler);
      setDuzenlenenId(null);
      setSecilenAlternatifId("");

      const mesajlar: Record<typeof karar, string> = {
        KABUL: `${oneriDersi.onerilenKod} kabul edildi ve dönem planınıza eklendi.`,
        DUZENLENDI: "Öneri düzenlendi ve seçtiğiniz ders dönem planınıza eklendi.",
        RED: `${oneriDersi.onerilenKod} reddedildi. Planınız değişmedi.`,
      };
      setBilgiMesaji(mesajlar[karar]);
    } catch {
      setKartHatalari((onceki) => ({
        ...onceki,
        [oneriDersi.id]: "Sunucuya bağlanılamadı. Lütfen yeniden deneyin.",
      }));
    } finally {
      setKararSuruyorId(null);
    }
  }

  function duzenlemeyiAc(oneriDersi: OneriDersiOzeti) {
    setDuzenlenenId(oneriDersi.id);
    const ilkUygun = dersler.find((d) => d.id !== oneriDersi.ders?.id);
    setSecilenAlternatifId(ilkUygun?.id ?? "");
    setKartHatalari((onceki) => {
      const kopya = { ...onceki };
      delete kopya[oneriDersi.id];
      return kopya;
    });
  }

  const seciliOgrenci = useMemo(
    () => ogrenciler.find((o) => o.id === seciliOgrenciId) ?? null,
    [ogrenciler, seciliOgrenciId],
  );
  const sonOneri = oneriler[0] ?? null;
  const planBaglantisi =
    seciliOgrenciId && seciliDonemId
      ? `/ders-secimi?ogrenci=${seciliOgrenciId}&donem=${seciliDonemId}`
      : "/ders-secimi";

  return (
    <>
      <div className="sayfa-baslik">
        <div>
          <h1>AI Ders Önerileri</h1>
          <p>
            {seciliOgrenci ? `Hedef: “${seciliOgrenci.hedef}”` : "Hedefine göre gerekçeli ders tavsiyeleri"}
            {plan ? ` · Plan: ${donemAdi(plan.donem)} (${plan.toplamAkts} / ${plan.donem.maxAkts} AKTS)` : ""}
          </p>
        </div>

        <div className="ust-aksiyonlar">
          <div className="alan alan-satir-ici">
            <label htmlFor="oneri-ogrenci-sec">Öğrenci</label>
            <select
              id="oneri-ogrenci-sec"
              className="girdi"
              value={seciliOgrenciId ?? ""}
              onChange={(e) => secimDegisti(Number(e.target.value), seciliDonemId)}
            >
              {ogrenciler.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.takmaAd}
                </option>
              ))}
            </select>
          </div>
          <div className="alan alan-satir-ici">
            <label htmlFor="oneri-donem-sec">Dönem</label>
            <select
              id="oneri-donem-sec"
              className="girdi"
              value={seciliDonemId ?? ""}
              onChange={(e) => secimDegisti(seciliOgrenciId, Number(e.target.value))}
            >
              {donemler.map((d) => (
                <option key={d.id} value={d.id}>
                  {donemAdi(d)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Kapatılamaz sabit tavsiye etiketi (FR-07, R-06) */}
      <div className="uyari uyari-ai bolum-alt" role="note">
        <strong>✦ {TAVSIYE_METNI}</strong>
        <div className="alan-ipucu" style={{ color: "inherit", opacity: 0.9 }}>
          Yapay zekâya yalnızca hedef, tamamlanan dersler, alınabilecek dersler ve plan kısıtları gönderilir.
          Takma ad, seviye ve notlar gönderilmez.
        </div>
      </div>

      {/* Eylem çubuğu */}
      <div className="kart bolum-alt">
        <div className="kart-alt-satir">
          <span className="ikincil-metin">
            Öneri yalnızca düğmeye bastığınızda istenir; uygulama günde en fazla 50 çağrı yapar.
          </span>
          <div className="dugme-grubu">
            <Link href={planBaglantisi} className="dugme">
              ← Elle planlamaya dön
            </Link>
            <button
              type="button"
              className="dugme dugme-ana"
              onClick={() => void yeniOneriAl()}
              disabled={!plan || yukleniyor || istekSuruyor}
            >
              {istekSuruyor ? "Öneri alınıyor…" : "✦ Yeni öneri al"}
            </button>
          </div>
        </div>
      </div>

      {/* Hata akışı (FR-09, AC-06) */}
      {hataMesaji && (
        <div className="uyari uyari-uyari bolum-alt" role="alert">
          <div className="kart-alt-satir">
            <div>
              <strong>▲ Öneri alınamadı:</strong> {hataMesaji}
              <div className="alan-ipucu" style={{ color: "inherit" }}>
                Mevcut planınız değişmedi; derslerinizi elle düzenlemeye devam edebilirsiniz.
              </div>
            </div>
            <Link href={planBaglantisi} className="dugme dugme-kucuk">
              Elle planlamaya git →
            </Link>
          </div>
        </div>
      )}

      {bilgiMesaji && (
        <div className="uyari uyari-basari bolum-alt" role="status">
          ✓ {bilgiMesaji}
        </div>
      )}

      {yukleniyor ? (
        <div className="kart">
          <p className="ikincil-metin">Plan ve öneri geçmişi yükleniyor…</p>
        </div>
      ) : !plan ? (
        <div className="kart">
          <div className="kart-baslik">
            <h2>Bu dönem için kayıtlı plan bulunmuyor</h2>
            <span className="rozet">FR-04</span>
          </div>
          <p className="ikincil-metin">
            Yapay zekâ önerisi alabilmek için önce bu dönem adına bir plan oluşturup kaydedin.
          </p>
          <div className="bolum-bosluk">
            <Link href={planBaglantisi} className="dugme dugme-ana">
              Ders Seçimi ve Plan oluştur →
            </Link>
          </div>
        </div>
      ) : (
        <div className="plan-izgara">
          {/* Sol: Son öneri kartları */}
          <div className="yigin">
            {!sonOneri ? (
              <section className="kart">
                <div className="kart-baslik">
                  <h2>Henüz öneri kaydı yok</h2>
                  <span className="rozet">FR-06</span>
                </div>
                <p className="ikincil-metin">
                  Yukarıdaki “Yeni öneri al” düğmesine basarak hedefinize uygun gerekçeli tavsiyeler isteyebilirsiniz.
                  Öneri servisi kapalıysa planınızı elle kurmaya devam edebilirsiniz.
                </p>
              </section>
            ) : (
              <>
                <section className="kart" aria-labelledby="son-oneri-baslik">
                  <div className="kart-baslik">
                    <div>
                      <h2 id="son-oneri-baslik">Son Öneri Özeti</h2>
                      <div className="alan-ipucu">
                        Model: <code>{sonOneri.model}</code> · İstem: <code>{sonOneri.istemSurumu}</code> ·{" "}
                        {tarihBicimle(sonOneri.tarih)}
                      </div>
                    </div>
                    <span className="rozet rozet-ai">✦ Tavsiye</span>
                  </div>
                  <p className="uyari-paragraf">
                    <strong>Özet:</strong> {sonOneri.ozet}
                  </p>
                  {sonOneri.uyarilar.length > 0 && (
                    <div className="uyari bolum-bosluk">
                      <strong>ℹ Uyarılar:</strong>
                      <ul className="ihlal-listesi">
                        {sonOneri.uyarilar.map((metin, i) => (
                          <li key={i}>{metin}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>

                {sonOneri.dersler.length === 0 ? (
                  <div className="kart">
                    <p className="ikincil-metin">Bu bilgilerle uygun bir ders önerisi bulunamadı.</p>
                  </div>
                ) : (
                  sonOneri.dersler.map((item) => {
                    const kuralDisi = item.ihlaller.length > 0 || item.ders === null;
                    const kararBilgisi = oneriKararBilgisi(item.karar);
                    const bekliyor = item.karar === "BEKLIYOR";
                    const duzenleniyor = duzenlenenId === item.id;
                    const suruyor = kararSuruyorId === item.id;
                    const kartHata = kartHatalari[item.id];
                    const alternatifDersler = dersler.filter((d) => d.id !== item.ders?.id);

                    return (
                      <article
                        key={item.id}
                        className={`kart oneri-karti${kuralDisi ? " oneri-karti-hata" : ""}`}
                      >
                        <div className="oneri-serit">
                          ✦ Yapay zekâ tavsiyesi · Resmî akademik karar değildir.
                        </div>

                        <div className="kart-alt-satir">
                          <div>
                            <span className={`ders-kodu${kuralDisi ? " metin-hata" : ""}`}>
                              {item.onerilenKod}
                            </span>{" "}
                            <strong>{item.ders ? item.ders.ad : "Katalogda bulunamadı"}</strong>
                            {item.ders && (
                              <span className="ikincil-metin"> · {item.ders.akts} AKTS</span>
                            )}
                          </div>
                          {kuralDisi ? (
                            <span className="rozet rozet-hata">✕ Kurallara uymuyor</span>
                          ) : (
                            <span className="rozet rozet-basari">✓ Kural motorundan geçti</span>
                          )}
                        </div>

                        <p className="uyari-paragraf">
                          <strong>Gerekçe:</strong> {item.gerekce}
                        </p>

                        <div className="ders-satir-ust">
                          <span className="alan-ipucu" style={{ marginTop: 0 }}>
                            Dayanaklar:
                          </span>
                          {item.dayanaklar.map((d) => (
                            <span key={d} className="rozet">
                              {dayanakEtiketi(d)}
                            </span>
                          ))}
                        </div>

                        {item.ihlaller.length > 0 && (
                          <div className="uyari uyari-hata" role="alert">
                            <strong>✕ Kural denetimi ihlali (plana eklenemez):</strong>
                            <ul className="ihlal-listesi">
                              {item.ihlaller.map((ihlal, i) => (
                                <li key={`${ihlal.kuralNo}-${i}`}>
                                  <strong>{ihlal.kuralNo}:</strong> {ihlal.mesaj}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {kartHata && (
                          <div className="uyari uyari-hata" role="alert">
                            ✕ {kartHata}
                          </div>
                        )}

                        {duzenleniyor && bekliyor && (
                          <div className="duzenle-kutusu">
                            <div className="alan">
                              <label htmlFor={`alternatif-${item.id}`}>
                                Öneri yerine eklenecek dersi seçin
                              </label>
                              <select
                                id={`alternatif-${item.id}`}
                                className="girdi"
                                value={secilenAlternatifId}
                                onChange={(e) =>
                                  setSecilenAlternatifId(
                                    e.target.value ? Number(e.target.value) : "",
                                  )
                                }
                              >
                                {alternatifDersler.map((d) => (
                                  <option key={d.id} value={d.id}>
                                    {d.kod} {d.ad} ({d.akts} AKTS)
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="dugme-grubu">
                              <button
                                type="button"
                                className="dugme dugme-ana dugme-kucuk"
                                disabled={suruyor || secilenAlternatifId === ""}
                                onClick={() =>
                                  void kararVer(item, "DUZENLENDI", Number(secilenAlternatifId))
                                }
                              >
                                {suruyor ? "Ekleniyor…" : "Seçilen dersi plana ekle"}
                              </button>
                              <button
                                type="button"
                                className="dugme dugme-kucuk"
                                onClick={() => setDuzenlenenId(null)}
                              >
                                Vazgeç
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="kart-alt-satir oneri-alt">
                          <div className="ders-satir-ust">
                            <span className={kararBilgisi.sinif}>
                              {kararBilgisi.ikon} {kararBilgisi.etiket}
                            </span>
                            {item.secilenDers && (
                              <span className="ikincil-metin">
                                Seçilen: <strong>{item.secilenDers.kod}</strong> {item.secilenDers.ad}
                              </span>
                            )}
                            {item.kararTarihi && (
                              <span className="alan-ipucu" style={{ marginTop: 0 }}>
                                {tarihBicimle(item.kararTarihi)}
                              </span>
                            )}
                          </div>

                          {bekliyor && (
                            <div className="dugme-grubu">
                              <button
                                type="button"
                                className="dugme dugme-ana dugme-kucuk"
                                disabled={kuralDisi || suruyor}
                                onClick={() => void kararVer(item, "KABUL")}
                              >
                                {kuralDisi ? "Plana ekle (kapalı)" : "✓ Kabul et"}
                              </button>
                              <button
                                type="button"
                                className="dugme dugme-kucuk"
                                disabled={suruyor}
                                onClick={() => duzenlemeyiAc(item)}
                              >
                                ✎ Düzenle
                              </button>
                              <button
                                type="button"
                                className="dugme dugme-hata dugme-kucuk"
                                disabled={suruyor}
                                onClick={() => void kararVer(item, "RED")}
                              >
                                ✕ Reddet
                              </button>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </>
            )}
          </div>

          {/* Sağ: Öneri geçmişi (FR-08, AC-07) */}
          <section className="kart" aria-labelledby="gecmis-baslik">
            <div className="kart-baslik">
              <h2 id="gecmis-baslik">Öneri Geçmişi</h2>
              <span className="rozet">FR-08 · {oneriler.length} kayıt</span>
            </div>

            {oneriler.length === 0 ? (
              <p className="ikincil-metin">Kayıtlı öneri geçmişi henüz yok.</p>
            ) : (
              <div className="yigin">
                {oneriler.map((kayit) => (
                  <div key={kayit.id} className="gecmis-grup">
                    <div className="kart-alt-satir">
                      <span className="kalin" style={{ fontSize: "0.86rem" }}>
                        {tarihBicimle(kayit.tarih)}
                      </span>
                      <span className="alan-ipucu" style={{ marginTop: 0 }}>
                        <code>{kayit.model}</code>
                      </span>
                    </div>
                    <p className="ikincil-metin" style={{ margin: "0.25rem 0 0.5rem" }}>
                      {kayit.ozet}
                    </p>
                    <ul className="liste">
                      {kayit.dersler.map((d) => {
                        const kb = oneriKararBilgisi(d.karar);
                        return (
                          <li
                            key={d.id}
                            className={`liste-satir${
                              d.ihlaller.length > 0 ? " liste-satir-hata" : ""
                            }`}
                          >
                            <div>
                              <span className="ders-kodu">{d.onerilenKod}</span>
                              {d.secilenDers ? ` → ${d.secilenDers.kod}` : ""}
                              <div className="ikincil-metin">{d.gerekce}</div>
                            </div>
                            <span className={kb.sinif}>
                              {kb.ikon} {kb.etiket}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            <p className="alan-ipucu bolum-bosluk">
              İstemin tam metni, ham model yanıtı ve API anahtarı saklanmaz.
            </p>
          </section>
        </div>
      )}
    </>
  );
}
