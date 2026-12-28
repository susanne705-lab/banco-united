import Link from "next/link";
import Image from "next/image";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ContactForm from "./ContactForm";
import { SectionTitle } from "@/components/ui";
import Reveal from "@/components/Reveal";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth";

export default async function ContactPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);
  const user = await getCurrentUser();

  return (
    <>
      <SiteHeader />
      <main id="main" className="container-page py-16">
        <SectionTitle eyebrow="Contact" title={tr(d, "landing.contactTitle")} subtitle={tr(d, "landing.contactDesc")} />
        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          {user ? (
            <ContactForm />
          ) : (
            <div className="card p-6">
              <p className="text-sm muted">{tr(d, "landing.contactLoginFirst")}</p>
              <div className="mt-4 flex gap-3">
                <Link href="/login" className="btn-primary">{tr(d, "nav.login")}</Link>
                <Link href="/register" className="btn-secondary">{tr(d, "nav.openAccount")}</Link>
              </div>
            </div>
          )}
          <div className="space-y-4">
            <Reveal>
              <figure className="overflow-hidden rounded-3xl border border-default shadow-soft">
                <Image
                  src="/media/equipe-conseil.webp"
                  alt={tr(d, "landing.teamCaption1")}
                  width={1600}
                  height={900}
                  className="h-auto w-full"
                  loading="lazy"
                />
              </figure>
            </Reveal>
            <div className="card p-6">
              <div className="text-sm font-bold">BANCO UNITED</div>
              <p className="mt-2 text-sm muted leading-relaxed">{tr(d, "landing.footerNote")}</p>
            </div>
            <div className="card p-6">
              <div className="text-sm font-bold">{tr(d, "landing.faqTitle")}</div>
              <p className="mt-2 text-sm muted">{tr(d, "landing.faqQ4")}</p>
              <p className="mt-1 text-sm">{tr(d, "landing.faqA4")}</p>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
