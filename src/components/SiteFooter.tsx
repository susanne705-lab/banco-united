import Link from "next/link";
import { getLocale, getDictionary, tr } from "@/lib/i18n";
import Logo from "@/components/Logo";

export default async function SiteFooter() {
  const locale = await getLocale();
  const dict = getDictionary(locale);

  return (
    <footer className="mt-24 border-t border-default bg-soft">
      <div className="container-page grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm muted">{tr(dict, "landing.footerDesc")}</p>
          <p className="mt-4 max-w-md text-xs muted leading-relaxed">{tr(dict, "landing.footerNote")}</p>
          <p className="mt-3 text-[11px] font-medium text-electric">{tr(dict, "common.envTest")} — {tr(dict, "common.testDisclaimer")}</p>
        </div>
        <div>
          <div className="text-xs font-bold uppercase tracking-wide muted">{tr(dict, "nav.solutions")}</div>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="muted hover:text-electric" href="/loans">{tr(dict, "nav.loans")}</Link></li>
            <li><Link className="muted hover:text-electric" href="/cards">{tr(dict, "nav.cards")}</Link></li>
            <li><Link className="muted hover:text-electric" href="/simulateur">Simulateur</Link></li>
            <li><Link className="muted hover:text-electric" href="/faq">{tr(dict, "nav.faq")}</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-xs font-bold uppercase tracking-wide muted">BANCO UNITED</div>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="muted hover:text-electric" href="/#about">{tr(dict, "nav.about")}</Link></li>
            <li><Link className="muted hover:text-electric" href="/contact">{tr(dict, "nav.contact")}</Link></li>
            <li><Link className="muted hover:text-electric" href="/login">{tr(dict, "nav.login")}</Link></li>
            <li><Link className="muted hover:text-electric" href="/register">{tr(dict, "nav.openAccount")}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-default">
        <div className="container-page flex flex-wrap items-center justify-between gap-3 py-5 text-xs muted">
          <span>© {new Date().getFullYear()} BANCO UNITED — {tr(dict, "landing.footerRights")}</span>
          <div className="flex flex-wrap gap-4">
            <Link href="/legal" className="hover:text-electric">{tr(dict, "landing.footerLegal")}</Link>
            <Link href="/privacy" className="hover:text-electric">{tr(dict, "landing.footerPrivacy")}</Link>
            <Link href="/terms" className="hover:text-electric">{tr(dict, "landing.footerTerms")}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
