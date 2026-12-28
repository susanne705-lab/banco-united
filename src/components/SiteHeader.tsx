import { getLocale, getDictionary, tr } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth";
import SiteHeaderBar from "@/components/SiteHeaderBar";

export default async function SiteHeader() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const user = await getCurrentUser();

  const items = [
    { href: "/", label: tr(dict, "nav.home") },
    { href: "/solutions", label: tr(dict, "nav.solutions") },
    { href: "/loans", label: tr(dict, "nav.loans") },
    { href: "/cards", label: tr(dict, "nav.cards") },
    { href: "/#about", label: tr(dict, "nav.about") },
    { href: "/faq", label: tr(dict, "nav.faq") },
    { href: "/contact", label: tr(dict, "nav.contact") }
  ];

  return (
    <SiteHeaderBar
      items={items}
      loginLabel={tr(dict, "nav.login")}
      registerLabel={tr(dict, "nav.openAccount")}
      dashboardLabel={tr(dict, "nav.dashboard")}
      menuLabel={tr(dict, "nav.menu")}
      signedIn={!!user}
    />
  );
}
