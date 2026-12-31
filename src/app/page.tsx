import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  BellRing,
  Calculator,
  Check,
  CreditCard,
  FileText,
  Fingerprint,
  Languages,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wallet,
  Zap
} from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import Simulator from "@/components/Simulator";
import ExplainerVideo from "@/components/ExplainerVideo";
import Reveal from "@/components/Reveal";
import CountUp from "@/components/CountUp";
import Image from "next/image";
import { SectionTitle } from "@/components/ui";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { buildAmortization } from "@/lib/finance";
import { formatMoney } from "@/lib/money";
import { getLoanSettings } from "@/lib/loans";
import { prisma } from "@/lib/db";

export default async function HomePage() {
  const locale = await getLocale();
  const d = getDictionary(locale);
  const settings = await getLoanSettings();
  const feeDef = await prisma.feeDefinition.findUnique({ where: { key: "APPLICATION_FEE" } });

  // Aperçu de simulation — calculé par le moteur financier (pas de valeur codée en dur)
  const demo = buildAmortization({
    principalCents: 5_000_000,
    months: 24,
    annualRateBps: settings.annualRateBps,
    startDate: new Date()
  });

  const faq = [1, 2, 3, 4, 5, 6].map((i) => ({
    q: tr(d, `landing.faqQ${i}`),
    a: tr(d, `landing.faqA${i}`)
  }));

  return (
    <>
      <SiteHeader />
      <main id="main">
        {/* ------------------------------------------------------------ HERO */}
        <section className="relative overflow-hidden hero-glow">
          <video
            className="pointer-events-none absolute inset-0 hidden h-full w-full object-cover opacity-40 mix-blend-screen [mask-image:linear-gradient(to_bottom,black,transparent)] dark:block"
            src="/media/hero-ambiance.mp4"
            autoPlay
            muted
            loop
            playsInline
            preload="none"
            aria-hidden
            tabIndex={-1}
          />
          <div className="absolute inset-0 grid-lines opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden />
          <div className="glow-blob left-[-120px] top-[-80px] h-[380px] w-[380px] bg-electric/40" aria-hidden />
          <div className="glow-blob right-[-80px] top-[120px] h-[340px] w-[340px] bg-violet/40" aria-hidden />
          <div className="container-page relative grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-electric to-violet px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(53,99,245,0.9)]">
                <span className="h-1.5 w-1.5 rounded-full bg-white anim-pulse-dot" aria-hidden />
                <Sparkles size={13} /> {tr(d, "landing.heroBadge")}
              </span>
              <h1 className="text-gradient mt-6 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.9rem]">
                {tr(d, "landing.heroTitle")}
              </h1>
              <p className="mt-5 max-w-xl text-lg muted">{tr(d, "landing.heroDesc")}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="#solutions" className="btn-primary">
                  {tr(d, "landing.ctaSolutions")} <ArrowRight size={16} />
                </Link>
                <Link href="#simulateur" className="btn-secondary">
                  <Calculator size={16} /> {tr(d, "landing.ctaSimulate")}
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs muted">
                <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} className="text-electric" /> RGPD</span>
                <span className="inline-flex items-center gap-1.5"><Lock size={14} className="text-electric" /> {tr(d, "landing.sec2")}</span>
                <span className="inline-flex items-center gap-1.5"><Languages size={14} className="text-electric" /> FR · EN · ES · DE</span>
              </div>
            </div>

            {/* Aperçu réel du simulateur */}
            <div className="relative animate-fade-up [animation-delay:120ms]">
              <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-electric/20 to-violet/20 blur-2xl" aria-hidden />
              <div className="card-premium relative p-6">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold uppercase tracking-wide muted">{tr(d, "simulator.title")}</div>
                  <span className="badge bg-electric-50 text-electric-700 dark:bg-electric/15 dark:text-electric-100">{(settings.annualRateBps / 100).toFixed(2)} %</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div className="card-soft p-4">
                    <div className="text-[11px] uppercase tracking-wide muted">{tr(d, "simulator.amount")}</div>
                    <div className="mt-1 text-lg font-bold">{formatMoney(demo.principalCents, locale)}</div>
                  </div>
                  <div className="card-soft p-4">
                    <div className="text-[11px] uppercase tracking-wide muted">{tr(d, "simulator.duration")}</div>
                    <div className="mt-1 text-lg font-bold">{demo.months} {tr(d, "common.month")}</div>
                  </div>
                </div>
                <div className="relative mt-4 overflow-hidden rounded-2xl p-5 text-white" style={{ background: "linear-gradient(135deg,#0d1733 0%,#16224a 48%,#2a1d63 100%)" }}>
                  <span className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-electric/40 blur-2xl" aria-hidden />
                  <div className="relative text-[11px] uppercase tracking-[0.16em] text-white/60">{tr(d, "simulator.monthly")}</div>
                  <div className="relative mt-1 text-4xl font-extrabold tracking-tight tabular-nums">{formatMoney(demo.totalMonthlyPaymentCents, locale)}</div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <div className="text-white/60 text-[11px]">{tr(d, "simulator.totalInterest")}</div>
                      <div className="font-semibold tabular-nums">{formatMoney(demo.totalInterestCents, locale)}</div>
                    </div>
                    <div>
                      <div className="text-white/60 text-[11px]">{tr(d, "simulator.totalRepayable")}</div>
                      <div className="font-semibold tabular-nums">{formatMoney(demo.totalRepayableCents, locale)}</div>
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between text-[11px] muted">
                  <span>{tr(d, "common.envTest")}</span>
                  <Link href="#simulateur" className="link inline-flex items-center gap-1">{tr(d, "landing.ctaSimulate")} <ArrowRight size={12} /></Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ VIDÉO */}
        <ExplainerVideo
          eyebrow={tr(d, "landing.videoEyebrow")}
          title={tr(d, "landing.videoTitle")}
          desc={tr(d, "landing.videoDesc")}
          points={[tr(d, "landing.videoPoint1"), tr(d, "landing.videoPoint2"), tr(d, "landing.videoPoint3")]}
          caption={tr(d, "landing.videoCaption")}
        />

        {/* ------------------------------------------------------------ À PROPOS */}
        <section id="about" className="container-page py-20">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <SectionTitle eyebrow="BANCO UNITED" title={tr(d, "landing.aboutTitle")} subtitle={tr(d, "landing.aboutDesc")} />
              <ul className="mt-6 space-y-3">
                {[1, 2, 3].map((i) => (
                  <li key={i} className="flex items-start gap-3 text-sm">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-electric-50 text-electric dark:bg-electric/15">
                      <Check size={12} />
                    </span>
                    {tr(d, `landing.aboutPoint${i}`)}
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Reveal className="sm:col-span-2">
                <figure className="overflow-hidden rounded-[22px] border border-default shadow-soft">
                  <Image
                    src="/media/equipe-reunion.webp"
                    alt={tr(d, "landing.teamCaption1")}
                    width={1600}
                    height={900}
                    className="h-auto w-full"
                    loading="lazy"
                  />
                </figure>
              </Reveal>
              {[
                { icon: <Banknote size={18} />, label: "2 %", sub: tr(d, "landing.loansPoint1") },
                { icon: <Wallet size={18} />, label: "6 – 84", sub: tr(d, "landing.loansPoint2") },
                { icon: <CreditCard size={18} />, label: "Free · Premium", sub: tr(d, "landing.cardsDesc") },
                { icon: <Fingerprint size={18} />, label: "KYC · 2FA", sub: tr(d, "landing.sec2") }
              ].map((c) => (
                <div key={c.label} className="card p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl brand-gradient text-white shadow-[0_10px_22px_-12px_rgba(53,99,245,0.9)]">{c.icon}</div>
                  <div className="mt-3 text-lg font-bold">{c.label}</div>
                  <div className="mt-1 text-xs muted leading-relaxed">{c.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ ÉQUIPE */}
        <section id="equipe" className="relative overflow-hidden py-20">
          <div className="container-page">
            <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center">
              <Reveal>
                <div>
                  <SectionTitle
                    eyebrow={tr(d, "landing.teamEyebrow")}
                    title={tr(d, "landing.teamTitle")}
                    subtitle={tr(d, "landing.teamDesc")}
                  />
                  <ul className="mt-6 space-y-3">
                    {[1, 2, 3].map((i) => (
                      <li key={i} className="flex items-start gap-3 text-sm">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-electric to-violet text-white">
                          <Check size={12} />
                        </span>
                        {tr(d, `landing.teamPoint${i}`)}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
              <div className="grid grid-cols-2 gap-4">
                <Reveal className="col-span-2">
                  <figure className="group relative overflow-hidden rounded-[22px] border border-default shadow-premium">
                    <Image
                      src="/media/equipe-atelier.webp"
                      alt={tr(d, "landing.teamCaption2")}
                      width={1600}
                      height={900}
                      className="h-auto w-full transition-transform duration-700 group-hover:scale-[1.04]"
                      loading="lazy"
                    />
                    <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent px-4 py-3 text-xs font-medium text-white">
                      {tr(d, "landing.teamCaption2")}
                    </figcaption>
                  </figure>
                </Reveal>
                <Reveal delay={90}>
                  <figure className="group relative h-full overflow-hidden rounded-[22px] border border-default shadow-card">
                    <Image
                      src="/media/equipe-collab.webp"
                      alt={tr(d, "landing.teamCaption3")}
                      width={1600}
                      height={900}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                      loading="lazy"
                    />
                    <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent px-3 py-2 text-[11px] font-medium text-white">
                      {tr(d, "landing.teamCaption3")}
                    </figcaption>
                  </figure>
                </Reveal>
                <Reveal delay={160}>
                  <figure className="group relative h-full overflow-hidden rounded-[22px] border border-default shadow-card">
                    <Image
                      src="/media/equipe-conseil.webp"
                      alt={tr(d, "landing.teamCaption1")}
                      width={1600}
                      height={900}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                      loading="lazy"
                    />
                    <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent px-3 py-2 text-[11px] font-medium text-white">
                      {tr(d, "landing.teamCaption1")}
                    </figcaption>
                  </figure>
                </Reveal>
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ SOLUTIONS */}
        <section id="solutions" className="bg-soft py-20">
          <div className="container-page">
            <SectionTitle center eyebrow="Solutions" title={tr(d, "landing.solutionsTitle")} subtitle={tr(d, "landing.solutionsDesc")} />
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {[
                { icon: <Banknote size={20} />, title: tr(d, "landing.sol1Title"), desc: tr(d, "landing.sol1Desc") },
                { icon: <CreditCard size={20} />, title: tr(d, "landing.sol2Title"), desc: tr(d, "landing.sol2Desc") },
                { icon: <Wallet size={20} />, title: tr(d, "landing.sol3Title"), desc: tr(d, "landing.sol3Desc") }
              ].map((s, i) => (
                <Reveal key={s.title} delay={i * 90} className="h-full">
                  <div className="card lift p-6">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-electric to-violet text-white">{s.icon}</div>
                    <h3 className="mt-4 text-lg font-bold">{s.title}</h3>
                    <p className="mt-2 text-sm muted leading-relaxed">{s.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ PRÊTS */}
        <section id="loans" className="container-page py-20">
          <div className="grid gap-12 lg:grid-cols-2">
            <div>
              <SectionTitle eyebrow="Prêts" title={tr(d, "landing.loansTitle")} subtitle={tr(d, "landing.loansDesc")} />
              <ul className="mt-6 space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <li key={i} className="flex items-start gap-3 text-sm">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-50 text-violet dark:bg-violet/20">
                      <Check size={12} />
                    </span>
                    {tr(d, `landing.loansPoint${i}`)}
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/loans" className="btn-secondary">{tr(d, "nav.loans")} <ArrowRight size={15} /></Link>
                <Link href="#simulateur" className="btn-primary"><Calculator size={15} /> {tr(d, "landing.ctaSimulate")}</Link>
              </div>
            </div>
            <div className="card overflow-hidden">
              <div className="border-b border-default px-5 py-4 text-sm font-bold">{tr(d, "simulator.schedule")} — 5 000 € …</div>
              <div className="table-wrap border-0">
                <table className="table">
                  <thead>
                    <tr>
                      <th>{tr(d, "simulator.number")}</th>
                      <th>{tr(d, "simulator.dueDate")}</th>
                      <th className="text-right">{tr(d, "simulator.payment")}</th>
                      <th className="text-right">{tr(d, "simulator.interest")}</th>
                      <th className="text-right">{tr(d, "simulator.balance")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {demo.schedule.slice(0, 5).map((r) => (
                      <tr key={r.number} className="tabular-nums">
                        <td className="muted">{r.number}</td>
                        <td>{r.dueDate.split("-").reverse().join("/")}</td>
                        <td className="text-right font-medium">{formatMoney(r.paymentCents, locale)}</td>
                        <td className="text-right">{formatMoney(r.interestCents, locale)}</td>
                        <td className="text-right">{formatMoney(r.balanceCents, locale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-default px-5 py-3 text-xs muted">
                {tr(d, "landing.simulatorDesc")}
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ CARTES */}
        <section id="cards" className="bg-soft py-20">
          <div className="container-page">
            <SectionTitle center eyebrow="Cartes virtuelles" title={tr(d, "landing.cardsTitle")} subtitle={tr(d, "landing.cardsDesc")} />
            <div className="mt-12 grid gap-6 md:grid-cols-2">
              {[
                {
                  name: tr(d, "landing.cardFreeName"),
                  price: tr(d, "landing.cardFreePrice"),
                  limit: tr(d, "landing.cardFreeLimit"),
                  points: [1, 2, 3, 4].map((i) => tr(d, `landing.cardFreePoint${i}`)),
                  gradient: "from-slate-800 to-navy",
                  featured: false
                },
                {
                  name: tr(d, "landing.cardPremiumName"),
                  price: tr(d, "landing.cardPremiumPrice"),
                  limit: tr(d, "landing.cardPremiumLimit"),
                  points: [1, 2, 3, 4].map((i) => tr(d, `landing.cardPremiumPoint${i}`)),
                  gradient: "from-electric to-violet",
                  featured: true
                }
              ].map((c, i) => (
                <Reveal key={c.name} delay={i * 120} className="h-full">
                <div className={`card lift h-full overflow-hidden ${c.featured ? "ring-2 ring-electric/30" : ""}`}>
                  <div className={`relative h-40 bg-gradient-to-br ${c.gradient} p-5 text-white`}>
                    <div className="flex items-start justify-between">
                      <div className="text-sm font-bold uppercase tracking-widest">BANCO UNITED</div>
                      <CreditCard size={22} className="opacity-80" />
                    </div>
                    <div className="absolute bottom-5 left-5 text-xl font-extrabold">{c.name}</div>
                    <div className="absolute bottom-5 right-5 text-xs text-white/70">•••• •••• •••• ••••</div>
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
                  </div>
                </div>
                </Reveal>
              ))}
            </div>
            <p className="mx-auto mt-6 max-w-3xl text-center text-xs muted leading-relaxed">{tr(d, "landing.cardsNote")}</p>
          </div>
        </section>

        {/* ------------------------------------------------------------ SIMULATEUR */}
        <section id="simulateur" className="container-page py-20">
          <SectionTitle eyebrow="Simulateur" title={tr(d, "landing.simulatorTitle")} subtitle={tr(d, "landing.simulatorDesc")} />
          <div className="mt-10">
            <Simulator defaultRateBps={settings.annualRateBps} applicationFeeCents={feeDef?.amountCents ?? 26500} />
          </div>
        </section>

        {/* ------------------------------------------------------------ ÉTAPES */}
        <section className="bg-soft py-20">
          <div className="container-page">
            <SectionTitle center eyebrow="Parcours" title={tr(d, "landing.stepsTitle")} />
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Reveal key={i} delay={(i - 1) * 110} className="h-full">
                  <div className="card lift relative h-full p-6">
                    <div className="absolute -top-4 left-6 flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-electric to-violet text-sm font-bold text-white">
                      {i}
                    </div>
                    <h3 className="mt-3 text-base font-bold">{tr(d, `landing.step${i}Title`)}</h3>
                    <p className="mt-2 text-sm muted leading-relaxed">{tr(d, `landing.step${i}Desc`)}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ AVANTAGES */}
        <section className="container-page py-20">
          <SectionTitle center eyebrow="Pourquoi nous" title={tr(d, "landing.advantagesTitle")} />
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: <BadgeCheck size={20} />, t: tr(d, "landing.adv1Title"), s: tr(d, "landing.adv1Desc") },
              { icon: <Zap size={20} />, t: tr(d, "landing.adv2Title"), s: tr(d, "landing.adv2Desc") },
              { icon: <SlidersHorizontal size={20} />, t: tr(d, "landing.adv3Title"), s: tr(d, "landing.adv3Desc") },
              { icon: <Languages size={20} />, t: tr(d, "landing.adv4Title"), s: tr(d, "landing.adv4Desc") }
            ].map((x, i) => (
              <Reveal key={x.t} delay={i * 80} className="h-full">
                <div className="card lift h-full p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl brand-gradient text-white shadow-[0_10px_22px_-12px_rgba(53,99,245,0.9)]">{x.icon}</div>
                  <h3 className="mt-4 font-bold">{x.t}</h3>
                  <p className="mt-1.5 text-sm muted leading-relaxed">{x.s}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ------------------------------------------------------------ SÉCURITÉ */}
        <section className="bg-soft py-20">
          <div className="container-page grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <SectionTitle eyebrow="Sécurité" title={tr(d, "landing.securityTitle")} subtitle={tr(d, "landing.securityDesc")} />
              <ul className="mt-6 space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <li key={i} className="flex items-start gap-3 text-sm">
                    <ShieldCheck size={16} className="mt-0.5 shrink-0 text-electric" /> {tr(d, `landing.sec${i}`)}
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-6">
              <Reveal>
                <figure className="overflow-hidden rounded-[22px] border border-default shadow-soft">
                  <Image
                    src="/media/illu-security.webp"
                    alt={tr(d, "landing.illuSecurityAlt")}
                    width={1600}
                    height={900}
                    className="h-auto w-full"
                    loading="lazy"
                  />
                </figure>
              </Reveal>
            <div className="card p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-navy text-white"><Lock size={18} /></div>
                <div>
                  <div className="text-sm font-bold">BANCO UNITED Security</div>
                  <div className="text-xs muted">{tr(d, "landing.footerNote")}</div>
                </div>
              </div>
              <div className="mt-6 space-y-3">
                {[
                  { icon: <Fingerprint size={15} />, label: tr(d, "landing.sec2") },
                  { icon: <FileText size={15} />, label: tr(d, "landing.sec4") },
                  { icon: <BellRing size={15} />, label: tr(d, "landing.sec5") }
                ].map((x) => (
                  <div key={x.label} className="card-soft flex items-center gap-3 px-4 py-3 text-sm">
                    <span className="text-electric">{x.icon}</span>
                    {x.label}
                  </div>
                ))}
              </div>
            </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ FAQ */}
        <section id="faq" className="container-page py-20">
          <SectionTitle center eyebrow="FAQ" title={tr(d, "landing.faqTitle")} />
          <div className="mx-auto mt-10 max-w-3xl space-y-3">
            {faq.map((f, i) => (
              <Reveal key={f.q} delay={i * 45}>
                <details className="card lift group px-5 py-4 open:shadow-glow">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold">
                  {f.q}
                  <span className="text-electric transition-transform group-open:rotate-45">+</span>
                </summary>
                  <p className="mt-3 text-sm muted leading-relaxed">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ------------------------------------------------------------ CONTACT */}
        <section id="contact" className="bg-soft py-20">
          <div className="container-page">
            <div className="card mx-auto max-w-3xl p-8 text-center">
              <SectionTitle center eyebrow="Contact" title={tr(d, "landing.contactTitle")} subtitle={tr(d, "landing.contactDesc")} />
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link href="/contact" className="btn-primary">{tr(d, "landing.contactSend")} <ArrowRight size={15} /></Link>
                <Link href="/faq" className="btn-secondary">{tr(d, "nav.faq")}</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
