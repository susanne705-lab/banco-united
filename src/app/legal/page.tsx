import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import LegalDoc from "@/components/LegalDoc";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { getLegalDoc } from "@/lib/legal";

export default async function LegalPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);
  const doc = getLegalDoc("legal", locale);
  return (
    <>
      <SiteHeader />
      <LegalDoc
        eyebrow={tr(d, "landing.footerLegal")}
        title={doc.title}
        intro={doc.intro}
        sections={doc.sections}
      />
      <SiteFooter />
    </>
  );
}
