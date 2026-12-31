import Link from "next/link";
import Image from "next/image";
import { Mail, MapPin, PhoneCall, ShieldCheck } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ContactForm from "./ContactForm";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth";

export default async function ContactPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);
  const user = await getCurrentUser();

  const infos = [
    { icon: MapPin, label: tr(d, "landing.contactLocLabel"), value: tr(d, "landing.contactLocValue"), href: null as string | null },
    { icon: Mail, label: tr(d, "landing.contactEmailLabel"), value: tr(d, "landing.contactEmailValue"), href: `mailto:${tr(d, "landing.contactEmailValue")}` },
    { icon: PhoneCall, label: tr(d, "landing.contactPhoneLabel"), value: tr(d, "landing.contactPhoneValue"), href: null as string | null }
  ];

  return (
    <>
      <SiteHeader />
      <main id="main" className="relative isolate overflow-hidden">
        {/* Décor : halo dégradé + grille de points, pensé d'abord pour le mobile */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-[660px] hero-glow [mask-image:linear-gradient(to_bottom,black_30%,transparent)] [-webkit-mask-image:linear-gradient(to_bottom,black_30%,transparent)]" />
          <div className="glow-blob left-[-140px] top-[180px] h-64 w-64 bg-[#3563f5]/25" />
          <div className="glow-blob right-[-150px] top-[60px] h-72 w-72 bg-[#7c5cff]/25" />
          <div className="grid-lines absolute inset-0 opacity-[0.10] [mask-image:radial-gradient(circle_at_20%_10%,black,transparent_65%)]" />
        </div>

        <div className="container-page relative py-10 sm:py-16 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            {/* Colonne formulaire */}
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-default surface px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-electric shadow-[0_8px_24px_-16px_rgba(53,99,245,0.6)]">
                <span className="h-1.5 w-1.5 rounded-full bg-electric anim-pulse-dot" />
                {tr(d, "nav.contact")}
              </span>
              <h1 className="mt-4 text-[2.35rem] font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.25rem]">
                {tr(d, "landing.contactHeading")}
              </h1>
              <span className="mt-5 block h-[3px] w-14 rounded-full bg-gradient-to-r from-[#3563f5] via-[#5a5cf0] to-[#7c5cff]" />
              <p className="mt-5 max-w-md text-[15px] muted leading-relaxed sm:text-base">{tr(d, "landing.contactDesc")}</p>

              <div className="mt-8">
                {user ? (
                  <ContactForm name={`${user.firstName} ${user.lastName}`} email={user.email} />
                ) : (
                  <div className="card p-6">
                    <p className="text-sm muted">{tr(d, "landing.contactLoginFirst")}</p>
                    <div className="mt-4 flex gap-3">
                      <Link href="/login" className="btn-primary">{tr(d, "nav.login")}</Link>
                      <Link href="/register" className="btn-secondary">{tr(d, "nav.openAccount")}</Link>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Visuel : carré dégradé décalé + photo + pastille flottante */}
            <div className="relative mx-auto w-full max-w-[520px] lg:max-w-none">
              <div
                aria-hidden
                className="absolute right-0 top-0 h-[80%] w-[72%] rounded-[22px] bg-gradient-to-br from-[#3563f5] via-[#5a5cf0] to-[#7c5cff] shadow-[0_30px_70px_-30px_rgba(53,99,245,0.7)]"
              />
              <div
                aria-hidden
                className="absolute right-[6%] top-[-10px] h-24 w-24 rounded-full border border-[#3563f5]/25 sm:h-32 sm:w-32"
              />
              <figure className="relative mr-[13%] mt-[11%] overflow-hidden rounded-[22px] border border-white/60 surface shadow-[0_26px_60px_-30px_rgba(16,24,40,0.55)] dark:border-white/10">
                <Image
                  src="/media/equipe-conseil.webp"
                  alt={tr(d, "landing.teamCaption1")}
                  width={1600}
                  height={900}
                  className="h-auto w-full"
                  priority
                />
              </figure>
              <div className="anim-float absolute bottom-[-18px] left-2 flex items-center gap-2.5 rounded-2xl glass px-3.5 py-2.5 shadow-[0_18px_40px_-22px_rgba(16,24,40,0.5)] sm:left-6">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#3563f5] to-[#7c5cff] text-white">
                  <ShieldCheck size={16} strokeWidth={2} />
                </span>
                <span className="text-xs font-semibold leading-tight sm:text-[13px]">{tr(d, "landing.contactBadge")}</span>
              </div>
            </div>
          </div>

          {/* Coordonnées : cartes empilées sur mobile, rangée aérée sur grand écran */}
          <div className="mt-20 grid gap-3 sm:mt-16 sm:grid-cols-3 sm:gap-8 sm:border-t sm:border-default sm:pt-10">
            {infos.map(({ icon: Icon, label, value, href }) => (
              <div
                key={label}
                className="lift flex items-start gap-4 rounded-2xl border border-default surface p-4 shadow-[0_14px_34px_-28px_rgba(16,24,40,0.5)] sm:border-0 sm:p-0 sm:shadow-none"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#3563f5] to-[#7c5cff] text-white shadow-[0_12px_26px_-14px_rgba(53,99,245,0.85)] sm:h-11 sm:w-11 sm:rounded-xl">
                  <Icon size={20} strokeWidth={1.7} />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{label}</div>
                  <div className="mt-1 break-words text-sm muted leading-relaxed">
                    {href ? (
                      <a href={href} className="hover:text-electric">{value}</a>
                    ) : (
                      value
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-8 text-xs muted leading-relaxed">{tr(d, "landing.contactAsideNote")}</p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
