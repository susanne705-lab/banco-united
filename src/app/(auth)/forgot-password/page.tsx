import Link from "next/link";
import FormShell from "@/components/FormShell";
import { forgotPasswordAction } from "@/app/auth-actions";
import { getDictionary, getLocale, tr } from "@/lib/i18n";

export const metadata = { title: "Mot de passe oublié" };

export default async function ForgotPasswordPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">{tr(d, "auth.forgotTitle")}</h1>
      <p className="mt-1.5 text-sm muted">{tr(d, "auth.forgotDesc")}</p>
      <div className="mt-8">
        <FormShell action={forgotPasswordAction} submitLabel={tr(d, "auth.sendCode")}>
          <div>
            <label className="label" htmlFor="email">{tr(d, "auth.email")}</label>
            <input id="email" name="email" type="email" required autoComplete="email" className="input" />
          </div>
        </FormShell>
      </div>
      <p className="mt-6 text-center text-sm muted">
        <Link href="/login" className="link">{tr(d, "auth.backToLogin")}</Link>
      </p>
    </div>
  );
}
