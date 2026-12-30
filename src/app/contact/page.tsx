import Link from "next/link";
import Image from "next/image";
import { Mail, MapPin, PhoneCall } from "lucide-react";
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
      <main id="main" className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 h-64 w-64 opacity-[0.16]"
          style={{
            backgroundImage: "radial-gradient(#3563f5 1.4px, transparent 1.4px)",
            backgroundSize: "18px 18px",
            maskImage: "radial-gradient(circle at 30% 30%, black, transparent 72%)",
            WebkitMaskImage: "radial-gradient(circle at 30% 30%, black, transparent 72%)"
          }}
        />
        <div className="container-page relative py-14 sm:py-20">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{tr(d, "landing.contactHeading")}</h1>
              <span className="mt-4 block h-[3px] w-10 rounded-full bg-gradient-to-r from-[#3563f5] to-[#7c5cff]" />
              <p className="mt-4 max-w-md text-sm muted leading-relaxed">{tr(d, "landing.contactDesc")}</p>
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

            <div className="relative">
              <div
                aria-hidden
                className="absolute right-0 top-0 h-[84%] w-[76%] rounded-[18px] bg-gradient-to-br from-[#3563f5] via-[#5a5cf0] to-[#7c5cff] shadow-[0_24px_60px_-24px_rgba(53,99,245,0.65)]"
              />
              <figure className="relative ml-0 mr-[14%] mt-[12%] overflow-hidden rounded-[18px] border border-default surface shadow-[0_18px_44px_-26px_rgba(16,24,40,0.35)]">
                <Image
                  src="/media/equipe-conseil.webp"
                  alt={tr(d, "landing.teamCaption1")}
                  width={1600}
                  height={900}
                  className="h-auto w-full"
                  priority
                />
              </figure>
            </div>
          </div>

          <div className="mt-16 grid gap-9 border-t border-default pt-10 sm:grid-cols-3">
            {infos.map(({ icon: Icon, label, value, href }) => (
              <div key={label} className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-soft text-electric">
                  <Icon size={20} strokeWidth={1.6} />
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
