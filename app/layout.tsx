import type { Metadata } from "next";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";
import { getSettings } from "@/lib/settings";
import { getLang } from "@/lib/i18n-server";
import { getLangMeta } from "@/lib/i18n";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", axes: ["opsz"] });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: { default: `${s.hotelName} ${s.tagline} · ${s.city}`, template: `%s · ${s.hotelName}` },
    description: s.heroSubtitle,
    icons: s.logo ? { icon: s.logo } : undefined,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [s, lang] = await Promise.all([getSettings(), getLang()]);
  const { dir } = getLangMeta(lang);
  const theme = { "--color-forest": s.primaryColor, "--color-moss": s.primaryColor, "--color-brass": s.accentColor } as React.CSSProperties;
  return (
    <html lang={lang} dir={dir} className={`${fraunces.variable} ${manrope.variable}`} style={theme} suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
