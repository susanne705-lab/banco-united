import Link from "next/link";
import { redirect } from "next/navigation";
import FormShell from "@/components/FormShell";
import { loginAction } from "@/app/auth-actions";
import { getCurrentUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";

export const metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const locale = await getLocale();
  const d = getDictionary(locale);
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">{tr(d, "auth.loginTitle")}</h1>
      <p className="mt-1.5 text-sm muted">{tr(d, "auth.loginSubtitle")}</p>

      {deleted ? (
        <div className="mt-6 rounded-xl border border-emerald-300/50 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
          {tr(d, "dashboard.privacyDeleted")}
        </div>
      ) : null}

      <div className="mt-8">
        <FormShell action={loginAction} submitLabel={tr(d, "auth.login")}>
          <div>
            <label className="label" htmlFor="email">{tr(d, "auth.email")}</label>
            <input id="email" name="email" type="email" autoComplete="email" required className="input" placeholder="vous@exemple.eu" />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="label" htmlFor="password">{tr(d, "auth.password")}</label>
              <Link href="/forgot-password" className="mb-1.5 text-xs link">{tr(d, "auth.forgot")}</Link>
            </div>
            <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
          </div>
        </FormShell>
      </div>

      <p className="mt-6 text-center text-sm muted">
        {tr(d, "auth.noAccount")} <Link href="/register" className="link font-semibold">{tr(d, "auth.register")}</Link>
      </p>
    </div>
  );
}
