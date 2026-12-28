import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check, CreditCard, Lock, ShieldCheck } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { SectionTitle } from "@/components/ui";
import Reveal from "@/components/Reveal";
import { getDictionary, getLocale, tr } from "@/lib/i18n";

export default async function CardsPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);

  const tiers = [
    {
      name: tr(d, "landing.cardFreeName"),
      price: tr(d, "landing.cardFreePrice"),
      limit: tr(d, "landing.cardFreeLimit"),
      points: [1, 2, 3, 4].map((i) => tr(d, `landing.cardFreePoint${i}`)),
      gradient: "from-slate-800 to-navy"
    },
    {
      name: tr(d, "landing.cardPremiumName"),
      price: tr(d, "landing.cardPremiumPrice"),
      limit: tr(d, "landing.cardPremiumLimit"),
      points: [1, 2, 3, 4].map((i) => tr(d, `landing.cardPremiumPoint${i}`)),
      gradient: "from-electric to-violet"
    }
  ];

  return (
    <>
      <SiteHeader />
      <main id="main">
        <section className="hero-glow border-b border-default">
          <div className="container-page py-16">
            <SectionTitle eyebrow={tr(d, "nav.cards")} title={tr(d, "landing.cardsTitle")} subtitle={tr(d, "landing.cardsDesc")} />
          </div>
        </section>

        <section className="container-page grid gap-6 py-16 md:grid-cols-2">
          {tiers.map((c, i) => (
            <Reveal key={c.name} delay={i * 110} className="h-full">
            <div className="card lift h-full overflow-hidden">
              <div className={`relative h-44 bg-gradient-to-br ${c.gradient} p-5 text-white`}>
                <div className="flex items-start justify-between">
                  <div className="text-sm font-bold uppercase tracking-widest">BANCO UNITED</div>
                  <CreditCard size={22} className="opacity-80" />
                </div>
                <div className="absolute bottom-5 left-5 text-xl font-extrabold">{c.name}</div>
              </div>
              <div className="p-6">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="text-lg font-bold">{c.price}</div>
                  <span className="badge bg-electric-50 text-electric-700 dark:bg-electric/15 dark:text-electric-100">{c.limit}</span>
                </div>
                <ul className="mt-4 space-y-2 text-sm">
                  {c.points.map((p) => (
                    <li key={p} className="flex items-start gap-2">
                      <Check size={15} className="mt-0.5 shrink-0 text-electric" /> {p}
                    </li>
                  ))}
                </ul>
                <Link href="/register" className="btn-primary btn-sm mt-6">
                  {tr(d, "nav.openAccount")} <ArrowRight size={14} />
                </Link>
              </div>
            </div>
            </Reveal>
          ))}
        </section>

        <section className="container-page pb-4">
          <figure className="overflow-hidden rounded-3xl border border-default shadow-soft">
            <Image
              src="/media/apercu-cartes.webp"
              alt={tr(d, "landing.shotCardsAlt")}
              width={1600}
              height={1000}
              className="h-auto w-full"
              sizes="(max-width: 1200px) 100vw, 1200px"
            />
          </figure>
          <figcaption className="mt-3 text-center text-xs muted">{tr(d, "landing.videoCaption")}</figcaption>
        </section>

        <section className="container-page pb-16">
          <div className="card flex flex-col gap-4 p-6 md:flex-row md:items-center md:gap-8">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-navy text-white"><Lock size={18} /></div>
            <p className="text-sm muted leading-relaxed">{tr(d, "landing.cardsNote")}</p>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[tr(d, "landing.sec3"), tr(d, "landing.sec2"), tr(d, "landing.sec5")].map((s) => (
              <div key={s} className="card-soft flex items-start gap-2 p-5 text-sm">
                <ShieldCheck size={15} className="mt-0.5 shrink-0 text-electric" /> {s}
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
