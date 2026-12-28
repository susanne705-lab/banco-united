import Link from "next/link";
import FormShell from "@/components/FormShell";
import { resetPasswordAction } from "@/app/auth-actions";
import { getDictionary, getLocale, tr } from "@/lib/i18n";

export const metadata = { title: "Nouveau mot de passe" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const locale = await getLocale();
  const d = getDictionary(locale);
  const params = await searchParams;
  const token = params.token ?? "";

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">{tr(d, "auth.resetTitle")}</h1>
      <div className="mt-8">
        <FormShell action={resetPasswordAction} submitLabel={tr(d, "common.save")}>
          <input type="hidden" name="token" value={token} />
          <div>
            <label className="label" htmlFor="password">{tr(d, "auth.newPassword")}</label>
            <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="confirmPassword">{tr(d, "auth.confirmPassword")}</label>
            <input id="confirmPassword" name="confirmPassword" type="password" required minLength={8} autoComplete="new-password" className="input" />
          </div>
        </FormShell>
      </div>
      <p className="mt-6 text-center text-sm muted">
        <Link href="/login" className="link">{tr(d, "auth.backToLogin")}</Link>
      </p>
    </div>
  );
}
