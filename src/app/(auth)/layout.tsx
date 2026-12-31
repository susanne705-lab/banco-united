import Link from "next/link";
import Logo from "@/components/Logo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ThemeToggle from "@/components/ThemeToggle";
import { getDictionary, getLocale, tr } from "@/lib/i18n";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const d = getDictionary(locale);

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Panneau de marque */}
      <aside className="relative hidden overflow-hidden bg-navy p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 grid-lines opacity-30" aria-hidden />
        <div className="absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-electric/30 blur-3xl" aria-hidden />
        <div className="absolute -left-20 bottom-0 h-72 w-72 rounded-full bg-violet/25 blur-3xl" aria-hidden />
        <div className="relative">
          <Logo dark />
        </div>
        <div className="relative max-w-md">
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight">{tr(d, "landing.heroTitle")}</h2>
          <p className="mt-4 text-sm text-white/70 leading-relaxed">{tr(d, "landing.heroDesc")}</p>
          <ul className="mt-8 space-y-3 text-sm text-white/80">
            <li>• {tr(d, "landing.aboutPoint1")}</li>
            <li>• {tr(d, "landing.aboutPoint2")}</li>
            <li>• {tr(d, "landing.aboutPoint3")}</li>
          </ul>
        </div>
        <p className="relative text-[11px] text-white/50">{tr(d, "common.testDisclaimer")}</p>
      </aside>

      {/* Formulaire */}
      <div className="flex flex-col">
        {/* Bandeau de marque compact — mobile uniquement, rappel du panneau de gauche */}
        <div className="relative overflow-hidden lg:hidden">
          <div aria-hidden className="absolute inset-0 brand-gradient" />
          <div aria-hidden className="absolute inset-0 grid-lines opacity-25 mix-blend-overlay" />
          <div aria-hidden className="absolute -right-10 -top-14 h-40 w-40 rounded-full bg-white/20 blur-2xl" />
          <div className="relative px-5 pb-5 pt-4 text-white">
            <div className="flex items-center justify-between gap-3">
              <Logo dark />
              <div className="flex items-center gap-1.5 rounded-xl bg-white/95 p-1 text-ink shadow-[0_10px_24px_-14px_rgba(16,24,40,0.7)]">
                <LanguageSwitcher />
                <ThemeToggle />
              </div>
            </div>
            <p className="mt-5 max-w-sm text-[15px] font-semibold leading-snug">{tr(d, "landing.heroTitle")}</p>
            <p className="mt-1.5 max-w-sm text-xs text-white/75 leading-relaxed">{tr(d, "landing.aboutPoint2")}</p>
          </div>
        </div>

        <div className="hidden items-center justify-end gap-2 px-5 py-4 lg:flex">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
        <main id="main" className="flex flex-1 items-center justify-center px-5 pb-12 pt-6 lg:pt-0">
          <div className="w-full max-w-md">{children}</div>
        </main>
        <div className="px-5 pb-6 text-center text-xs muted">
          <Link href="/" className="link">{tr(d, "nav.home")}</Link>
        </div>
      </div>
    </div>
  );
}
