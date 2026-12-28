import Link from "next/link";
import FormShell from "@/components/FormShell";
import { twoFactorLoginAction } from "@/app/auth-actions";
import { getDictionary, getLocale, tr } from "@/lib/i18n";

export const metadata = { title: "Authentification à deux facteurs" };

export default async function TwoFactorPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">{tr(d, "auth.twoFactorTitle")}</h1>
      <p className="mt-1.5 text-sm muted">{tr(d, "auth.twoFactorDesc")}</p>
      <div className="mt-8">
        <FormShell action={twoFactorLoginAction} submitLabel={tr(d, "auth.verify")}>
          <div>
            <label className="label" htmlFor="code">{tr(d, "auth.code")}</label>
            <input id="code" name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} required className="input tracking-[0.4em] text-center text-lg" />
          </div>
        </FormShell>
      </div>
      <p className="mt-6 text-center text-sm muted">
        <Link href="/login" className="link">{tr(d, "auth.backToLogin")}</Link>
      </p>
    </div>
  );
}
