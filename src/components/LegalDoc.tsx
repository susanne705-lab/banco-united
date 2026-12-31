import PageHero from "@/components/PageHero";

type LegalSection = { heading: string; text: string };

/**
 * Mise en page commune des documents légaux : même héros que les autres pages,
 * lecture confortable et sommaire collant sur grand écran.
 */
export default function LegalDoc({
  eyebrow,
  title,
  intro,
  sections
}: {
  eyebrow: string;
  title: string;
  intro: string;
  sections: LegalSection[];
}) {
  const anchor = (i: number) => `section-${i + 1}`;

  return (
    <main id="main">
      <PageHero eyebrow={eyebrow} title={title} subtitle={intro} size="md" />
      <div className="container-page pb-20">
        <div className="grid gap-10 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-14">
          <nav aria-label={title} className="hidden lg:block">
            <div className="sticky top-24 space-y-1.5 border-l border-default pl-4">
              {sections.map((s, i) => (
                <a
                  key={s.heading}
                  href={`#${anchor(i)}`}
                  className="block text-sm leading-snug muted transition-colors hover:text-electric"
                >
                  {s.heading}
                </a>
              ))}
            </div>
          </nav>

          <div className="max-w-3xl space-y-8">
            {sections.map((s, i) => (
              <section key={s.heading} id={anchor(i)} className="scroll-mt-28">
                <h2 className="flex items-start gap-3 text-lg font-bold">
                  <span className="mt-1 h-5 w-1 shrink-0 rounded-full brand-gradient" aria-hidden />
                  {s.heading}
                </h2>
                <p className="mt-2.5 pl-4 text-sm muted leading-relaxed">{s.text}</p>
              </section>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
