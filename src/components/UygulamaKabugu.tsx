"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type MenuOgesi = {
  yol: string;
  etiket: string;
  kisaEtiket: string;
  ikon: ReactNode;
};

const menuOgeleri: MenuOgesi[] = [
  {
    yol: "/",
    etiket: "Öğrenci Panosu",
    kisaEtiket: "Pano",
    ikon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M3 10.5 12 3l9 7.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M5 9.5V20h14V9.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    yol: "/ders-secimi",
    etiket: "Ders Seçimi",
    kisaEtiket: "Ders Seç",
    ikon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <path d="m8.5 12 2.5 2.5 4.5-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    yol: "/oneriler",
    etiket: "AI Önerileri",
    kisaEtiket: "AI Öneri",
    ikon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="m12 3 2.2 6.3L20.5 12l-6.3 2.7L12 21l-2.2-6.3L3.5 12l6.3-2.7L12 3Z" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    yol: "/danisman",
    etiket: "Danışman",
    kisaEtiket: "Danışman",
    ikon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4.5 20a7.5 7.5 0 0 1 15 0" strokeLinecap="round" />
      </svg>
    ),
  },
];

function aktifMi(mevcutYol: string, hedefYol: string): boolean {
  if (hedefYol === "/") return mevcutYol === "/";
  return mevcutYol === hedefYol || mevcutYol.startsWith(`${hedefYol}/`);
}

export function UygulamaKabugu({ children }: { children: ReactNode }) {
  const mevcutYol = usePathname();

  return (
    <div className="kabuk">
      <a href="#ana-icerik" className="atla-baglantisi">
        Ana içeriğe geç
      </a>

      <header className="ust-cubuk">
        <div className="ust-cubuk-ic">
          <Link href="/" className="marka">
            <span className="marka-rozet" aria-hidden="true">
              DP
            </span>
            <span>Ders Planlama</span>
          </Link>

          <nav className="masaustu-menu" aria-label="Ana menü">
            {menuOgeleri.map((oge) => (
              <Link
                key={oge.yol}
                href={oge.yol}
                className="menu-baglanti"
                aria-current={aktifMi(mevcutYol, oge.yol) ? "page" : undefined}
              >
                {oge.etiket}
              </Link>
            ))}
          </nav>

          <span className="rol-etiketi">Örnek görünüm</span>
        </div>
      </header>

      <div className="bilgi-seridi">
        <div className="bilgi-seridi-ic">
          <span>Bütün dersler, kurallar ve kullanıcılar varsayımsaldır.</span>
          <span>Öneriler ve onaylar resmî akademik karar değildir.</span>
        </div>
      </div>

      <main id="ana-icerik" className="ana-icerik">
        {children}
      </main>

      <footer className="alt-bilgi">
        <div className="alt-bilgi-ic">
          <span>Ders Planlama · AI destekli dönem planlama uygulaması (MVP)</span>
          <span>Sentetik veri ile çalışır · Kural denetimi AI olmadan da aktiftir.</span>
        </div>
      </footer>

      <nav className="mobil-alt-menu" aria-label="Mobil menü">
        {menuOgeleri.map((oge) => (
          <Link
            key={oge.yol}
            href={oge.yol}
            className="mobil-menu-baglanti"
            aria-current={aktifMi(mevcutYol, oge.yol) ? "page" : undefined}
          >
            {oge.ikon}
            <span>{oge.kisaEtiket}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
