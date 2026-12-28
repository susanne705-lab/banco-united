import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { getDictionary, getLocale } from "@/lib/i18n";
import { LocaleProvider } from "@/components/LocaleProvider";
import BrandLoader from "@/components/BrandLoader";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "BANCO UNITED — Your Financial Future, United.",
    template: "%s · BANCO UNITED"
  },
  description:
    "BANCO UNITED — plateforme européenne de financement et de services financiers numériques : prêts, cartes virtuelles, simulateur et espace client.",
  applicationName: "BANCO UNITED",
  robots: { index: true, follow: true }
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1020" }
  ]
};

const themeScript = `(function(){try{var t=localStorage.getItem('bu_theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d)document.documentElement.classList.add('dark');if(sessionStorage.getItem('bu_loader_seen')){document.documentElement.classList.add('bu-loader-skip');}else{sessionStorage.setItem('bu_loader_seen','1');}}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const dict = getDictionary(locale);

  return (
    <html lang={locale} className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-electric focus:px-4 focus:py-2 focus:text-white"
        >
          Aller au contenu
        </a>
        <BrandLoader />
        <LocaleProvider locale={locale} dict={dict}>
          {children}
        </LocaleProvider>
      </body>
    </html>
  );
}
