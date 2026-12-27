import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TACTIQ AI — Football Intelligence",
  description: "Analisis pertandingan sepak bola berbasis data, bukan sekadar posisi klasemen."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}