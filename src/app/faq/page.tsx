import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import PageHero from "@/components/PageHero";
import { getDictionary, getLocale, tr } from "@/lib/i18n";

export default async function FaqPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);

  const faq = [1, 2, 3, 4, 5, 6].map((i) => ({ q: tr(d, `landing.faqQ${i}`), a: tr(d, `landing.faqA${i}`) }));

  return (
    <>
      <SiteHeader />
      <main id="main">
        <PageHero center eyebrow="FAQ" title={tr(d, "landing.faqTitle")} size="md" />
        <div className="container-page pb-16">
          <div className="mx-auto max-w-3xl space-y-3">
            {faq.map((f) => (
              <details key={f.q} className="card group overflow-hidden px-5 py-4 transition-colors open:border-electric/35 sm:px-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold">
                  <span className="flex items-start gap-3">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md brand-gradient text-[11px] font-bold text-white">
                      ?
                    </span>
                    {f.q}
                  </span>
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-soft text-electric transition-transform duration-200 group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 pl-8 text-sm muted leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
