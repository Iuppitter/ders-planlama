import type { Metadata, Viewport } from "next";
import { UygulamaKabugu } from "@/components/UygulamaKabugu";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ders Planlama",
  description: "AI destekli ders ve dönem planlama uygulaması",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>
        <UygulamaKabugu>{children}</UygulamaKabugu>
      </body>
    </html>
  );
}
