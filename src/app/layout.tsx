import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Source_Sans_3, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Shell } from "@/components/Shell";

const display = Bricolage_Grotesque({ subsets: ["latin"], weight: ["600", "800"], variable: "--font-display" });
const body = Source_Sans_3({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-body" });
const data = JetBrains_Mono({ subsets: ["latin"], weight: ["500"], variable: "--font-data" });

export const metadata: Metadata = {
  title: { default: "Cuenca Viva", template: "%s · Cuenca Viva" },
  description: "Registrar, priorizar, corregir y verificar la contaminación de quebradas, ríos, lagos, humedales, acuíferos y costas.",
};

export const viewport: Viewport = { themeColor: "#10262E", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${display.variable} ${body.variable} ${data.variable}`}>
      <body>
        <Providers>
          <Shell>{children}</Shell>
        </Providers>
      </body>
    </html>
  );
}
