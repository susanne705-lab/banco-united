import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { SectionTitle } from "@/components/ui";
import { getDictionary, getLocale, tr } from "@/lib/i18n";

export default async function FaqPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);

  const faq = [1, 2, 3, 4, 5, 6].map((i) => ({ q: tr(d, `landing.faqQ${i}`), a: tr(d, `landing.faqA${i}`) }));

  return (
    <>
      <SiteHeader />
      <main id="main" className="container-page py-16">
        <SectionTitle center eyebrow="FAQ" title={tr(d, "landing.faqTitle")} />
        <div className="mx-auto mt-10 max-w-3xl space-y-3">
          {faq.map((f) => (
            <details key={f.q} className="card group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold">
                {f.q}
                <span className="text-electric transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm muted leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
