import Link from "next/link";
import { redirect } from "next/navigation";
import FormShell from "@/components/FormShell";
import { registerAction } from "@/app/auth-actions";
import { getCurrentUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";

export const metadata = { title: "Ouvrir un compte" };

const COUNTRIES = ["FR", "BE", "LU", "DE", "ES", "IT", "PT", "NL", "IE", "AT", "FI", "GR", "EE", "LV", "LT", "SK", "SI", "HR", "CY", "MT"];

export default async function RegisterPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">{tr(d, "auth.registerTitle")}</h1>
      <p className="mt-1.5 text-sm muted">{tr(d, "auth.registerSubtitle")}</p>

      <div className="mt-8">
        <FormShell action={registerAction} submitLabel={tr(d, "auth.register")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="firstName">{tr(d, "auth.firstName")}</label>
              <input id="firstName" name="firstName" required autoComplete="given-name" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="lastName">{tr(d, "auth.lastName")}</label>
              <input id="lastName" name="lastName" required autoComplete="family-name" className="input" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="email">{tr(d, "auth.email")}</label>
            <input id="email" name="email" type="email" required autoComplete="email" className="input" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="phone">{tr(d, "auth.phone")}</label>
              <input id="phone" name="phone" required autoComplete="tel" className="input" placeholder="+33 6 12 34 56 78" />
            </div>
            <div>
              <label className="label" htmlFor="birthDate">{tr(d, "auth.birthDate")}</label>
              <input id="birthDate" name="birthDate" type="date" required max="2010-01-01" className="input" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="country">{tr(d, "auth.country")}</label>
              <select id="country" name="country" required defaultValue={locale === "fr" ? "FR" : locale === "de" ? "DE" : locale === "es" ? "ES" : "IE"} className="select">
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="postalCode">{tr(d, "auth.postalCode")}</label>
              <input id="postalCode" name="postalCode" required autoComplete="postal-code" className="input" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="address">{tr(d, "auth.address")}</label>
            <input id="address" name="address" required autoComplete="street-address" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="city">{tr(d, "auth.city")}</label>
            <input id="city" name="city" required autoComplete="address-level2" className="input" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="password">{tr(d, "auth.password")}</label>
              <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="confirmPassword">{tr(d, "auth.confirmPassword")}</label>
              <input id="confirmPassword" name="confirmPassword" type="password" required minLength={8} autoComplete="new-password" className="input" />
            </div>
          </div>
          <label className="flex items-start gap-2.5 text-xs muted">
            <input type="checkbox" name="accept" required className="mt-0.5 h-4 w-4 rounded border-default accent-[#3563F5]" />
            <span>
              {tr(d, "auth.agree")}{" "}
              <Link href="/terms" className="link">{tr(d, "landing.footerTerms")}</Link> ·{" "}
              <Link href="/privacy" className="link">{tr(d, "landing.footerPrivacy")}</Link>
            </span>
          </label>
        </FormShell>
      </div>

      <p className="mt-6 text-center text-sm muted">
        {tr(d, "auth.haveAccount")} <Link href="/login" className="link font-semibold">{tr(d, "auth.login")}</Link>
      </p>
    </div>
  );
}
