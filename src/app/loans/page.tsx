import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Calculator, Check, Info } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { SectionTitle } from "@/components/ui";
import Reveal from "@/components/Reveal";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { getLoanSettings } from "@/lib/loans";
import { buildAmortization } from "@/lib/finance";
import { formatMoney } from "@/lib/money";

export default async function LoansPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);
  const settings = await getLoanSettings();

  const example = buildAmortization({
    principalCents: 5_000_000,
    months: 24,
    annualRateBps: settings.annualRateBps,
    startDate: new Date()
  });

  return (
    <>
      <SiteHeader />
      <main id="main">
        <section className="hero-glow border-b border-default">
          <div className="container-page py-16">
            <SectionTitle eyebrow={tr(d, "nav.loans")} title={tr(d, "landing.loansTitle")} subtitle={tr(d, "landing.loansDesc")} />
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/simulateur" className="btn-primary"><Calculator size={16} /> {tr(d, "landing.ctaSimulate")}</Link>
              <Link href="/register" className="btn-secondary">{tr(d, "nav.openAccount")} <ArrowRight size={15} /></Link>
            </div>
          </div>
        </section>

        <section className="container-page pt-12">
          <figure className="overflow-hidden rounded-3xl border border-default shadow-soft">
            <Image
              src="/media/apercu-simulateur.webp"
              alt={tr(d, "landing.shotSimAlt")}
              width={1600}
              height={1000}
              className="h-auto w-full"
              sizes="(max-width: 1200px) 100vw, 1200px"
              priority
            />
          </figure>
          <figcaption className="mt-3 text-center text-xs muted">{tr(d, "landing.videoCaption")}</figcaption>
        </section>

        <section className="container-page grid gap-10 py-16 lg:grid-cols-2">
          <div className="card p-6">
            <h2 className="text-lg font-bold">{tr(d, "landing.simulatorTitle")}</h2>
            <p className="mt-1 text-sm muted">{tr(d, "landing.simulatorDesc")}</p>
            <dl className="mt-6 space-y-4 text-sm">
              {[
                [tr(d, "simulator.amount"), formatMoney(example.principalCents, locale)],
                [tr(d, "simulator.duration"), `${example.months} ${tr(d, "common.month")}`],
                [tr(d, "simulator.rate"), `${(example.annualRateBps / 100).toFixed(2)} %`],
                [tr(d, "simulator.monthly"), formatMoney(example.totalMonthlyPaymentCents, locale)],
                [tr(d, "simulator.totalInterest"), formatMoney(example.totalInterestCents, locale)],
                [tr(d, "simulator.totalRepayable"), formatMoney(example.totalRepayableCents, locale)]
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between border-b border-default pb-3 last:border-0">
                  <dt className="muted">{k}</dt>
                  <dd className="font-semibold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 flex items-start gap-2 text-[11px] muted">
              <Info size={13} className="mt-0.5 shrink-0" /> {tr(d, "simulator.indicative")}
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold">{tr(d, "landing.stepsTitle")}</h2>
            <ol className="mt-5 space-y-4">
              {[1, 2, 3].map((i) => (
                <li key={i} className="card flex gap-4 p-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-electric to-violet text-sm font-bold text-white">{i}</span>
                  <div>
                    <div className="font-semibold">{tr(d, `landing.step${i}Title`)}</div>
                    <p className="mt-1 text-sm muted">{tr(d, `landing.step${i}Desc`)}</p>
                  </div>
                </li>
              ))}
            </ol>
            <ul className="mt-6 space-y-2 text-sm">
              {[1, 2, 3, 4].map((i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check size={15} className="mt-0.5 shrink-0 text-electric" /> {tr(d, `landing.loansPoint${i}`)}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-soft py-16">
          <div className="container-page">
            <h2 className="text-xl font-bold">{tr(d, "landing.faqTitle")}</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {[1, 2, 3, 5].map((i) => (
                <Reveal key={i} delay={(i % 4) * 80} className="h-full">
                <div className="card lift h-full p-5">
                  <div className="text-sm font-semibold">{tr(d, `landing.faqQ${i}`)}</div>
                  <p className="mt-2 text-sm muted">{tr(d, `landing.faqA${i}`)}</p>
                </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
