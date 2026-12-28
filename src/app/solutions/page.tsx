import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Banknote, Check, CreditCard, Wallet } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { SectionTitle } from "@/components/ui";
import Reveal from "@/components/Reveal";
import { getDictionary, getLocale, tr } from "@/lib/i18n";

export default async function SolutionsPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);

  const items = [
    { icon: <Banknote size={20} />, title: tr(d, "landing.sol1Title"), desc: tr(d, "landing.sol1Desc"), href: "/loans" },
    { icon: <CreditCard size={20} />, title: tr(d, "landing.sol2Title"), desc: tr(d, "landing.sol2Desc"), href: "/cards" },
    { icon: <Wallet size={20} />, title: tr(d, "landing.sol3Title"), desc: tr(d, "landing.sol3Desc"), href: "/register" }
  ];

  return (
    <>
      <SiteHeader />
      <main id="main" className="container-page py-16">
        <SectionTitle eyebrow={tr(d, "nav.solutions")} title={tr(d, "landing.solutionsTitle")} subtitle={tr(d, "landing.solutionsDesc")} />
        <Reveal className="mt-10">
          <figure className="overflow-hidden rounded-3xl border border-default shadow-soft">
            <Image
              src="/media/illu-app.webp"
              alt={tr(d, "landing.illuAppAlt")}
              width={1600}
              height={900}
              className="h-auto w-full"
              priority
            />
          </figure>
        </Reveal>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {items.map((s, i) => (
            <Reveal key={s.title} delay={i * 90} className="h-full">
            <div className="card lift flex h-full flex-col p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-electric to-violet text-white">{s.icon}</div>
              <h2 className="mt-4 text-lg font-bold">{s.title}</h2>
              <p className="mt-2 flex-1 text-sm muted leading-relaxed">{s.desc}</p>
              <Link href={s.href} className="btn-secondary btn-sm mt-5 self-start">
                {tr(d, "common.view")} <ArrowRight size={14} />
              </Link>
            </div>
            </Reveal>
          ))}
        </div>

        <div className="card mt-12 grid gap-8 p-8 lg:grid-cols-2">
          <div>
            <h2 className="text-xl font-bold">{tr(d, "landing.advantagesTitle")}</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {[1, 2, 3, 4].map((i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check size={15} className="mt-0.5 shrink-0 text-electric" />
                  <span>
                    <strong>{tr(d, `landing.adv${i}Title`)}</strong> — {tr(d, `landing.adv${i}Desc`)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-xl font-bold">{tr(d, "landing.securityTitle")}</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {[1, 2, 3, 4, 5].map((i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check size={15} className="mt-0.5 shrink-0 text-violet" /> {tr(d, `landing.sec${i}`)}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Reveal className="mt-12">
          <figure className="overflow-hidden rounded-3xl border border-default shadow-soft">
            <Image
              src="/media/apercu-admin.webp"
              alt={tr(d, "landing.shotAdminAlt")}
              width={1440}
              height={900}
              className="h-auto w-full"
              loading="lazy"
            />
          </figure>
        </Reveal>

        <div className="mt-12 text-center">
          <Link href="/simulateur" className="btn-primary">
            {tr(d, "landing.ctaSimulate")} <ArrowRight size={16} />
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
