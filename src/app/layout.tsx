import type { Metadata, Viewport } from "next";
import { Inter, Montserrat } from "next/font/google";
import { cookies, headers } from "next/headers";
import { Toaster } from "@/components/ui/sonner";
import { Analytics } from "@/components/site/consent";
import { CountryProvider } from "@/components/site/country";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { ThemeProvider } from "@/components/site/theme";
import { COUNTRY_COOKIE, parseCountry } from "@/lib/country";
import { publicEnv } from "@/lib/env";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], display: "swap" });

const description =
  "Understand Money. Master Your Decisions. Build Your Wealth. Practical US & Canadian financial calculators, toolkits, and educational resources from LifeVerage.";

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.siteUrl),
  title: { default: "LifeVerage — Financial Education & Wealth Planning", template: "%s | LifeVerage" },
  description,
  openGraph: { type: "website", siteName: "LifeVerage", locale: "en_US", title: "LifeVerage — Financial Education & Wealth Planning", description },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#FAF9F6",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [hdrs, store] = await Promise.all([headers(), cookies()]);
  const nonce = hdrs.get("x-nonce") ?? undefined;
  const initialCountry = parseCountry(store.get(COUNTRY_COOKIE)?.value);

  return (
    <html lang="en" className={`${inter.variable} ${montserrat.variable}`} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col">
        <ThemeProvider nonce={nonce}>
          <CountryProvider initialCountry={initialCountry}>
            <a href="#main" className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
              Skip to content
            </a>
            <Header />
            <main id="main" className="flex-1">{children}</main>
            <Footer />
            <Toaster position="bottom-center" />
            <Analytics nonce={nonce} />
          </CountryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
