import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import LegalDoc from "@/components/LegalDoc";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { getLegalDoc } from "@/lib/legal";

export default async function TermsPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);
  const doc = getLegalDoc("terms", locale);
  return (
    <>
      <SiteHeader />
      <LegalDoc
        eyebrow={tr(d, "landing.footerTerms")}
        title={doc.title}
        intro={doc.intro}
        sections={doc.sections}
      />
      <SiteFooter />
    </>
  );
}
