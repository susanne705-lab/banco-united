import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import LegalDoc from "@/components/LegalDoc";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { getLegalDoc } from "@/lib/legal";

export default async function PrivacyPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);
  const doc = getLegalDoc("privacy", locale);
  return (
    <>
      <SiteHeader />
      <LegalDoc
        eyebrow={tr(d, "landing.footerPrivacy")}
        title={doc.title}
        intro={doc.intro}
        sections={doc.sections}
      />
      <SiteFooter />
    </>
  );
}
