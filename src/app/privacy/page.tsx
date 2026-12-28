import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { getLocale } from "@/lib/i18n";
import { getLegalDoc } from "@/lib/legal";

export default async function LegalPage() {
  const locale = await getLocale();
  const doc = getLegalDoc("privacy", locale);
  return (
    <>
      <SiteHeader />
      <main id="main" className="container-page max-w-3xl py-16">
        <h1 className="text-3xl font-bold tracking-tight">{doc.title}</h1>
        <p className="mt-4 text-sm muted leading-relaxed">{doc.intro}</p>
        <div className="mt-10 space-y-8">
          {doc.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="text-lg font-bold">{s.heading}</h2>
              <p className="mt-2 text-sm muted leading-relaxed">{s.text}</p>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
