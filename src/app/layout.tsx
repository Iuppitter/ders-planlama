import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ders Planlama",
  description: "AI destekli ders ve dönem planlama uygulaması",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
