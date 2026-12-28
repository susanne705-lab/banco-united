import Link from "next/link";
import { redirect } from "next/navigation";
import FormShell from "@/components/FormShell";
import { adminLoginAction } from "@/app/auth-actions";
import { getCurrentAdmin } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import Logo from "@/components/Logo";

export const metadata = { title: "Administration — Connexion" };

export default async function AdminLoginPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);
  const admin = await getCurrentAdmin();
  if (admin) redirect("/admin");

  return (
    <div className="flex min-h-screen items-center justify-center bg-soft px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <div className="card p-6">
          <h1 className="text-xl font-bold tracking-tight">{tr(d, "admin.console")}</h1>
          <p className="mt-1 text-sm muted">{tr(d, "auth.loginSubtitle")}</p>
          <div className="mt-6">
            <FormShell action={adminLoginAction} submitLabel={tr(d, "auth.login")}>
              <div>
                <label className="label" htmlFor="email">{tr(d, "auth.email")}</label>
                <input id="email" name="email" type="email" required className="input" autoComplete="email" />
              </div>
              <div>
                <label className="label" htmlFor="password">{tr(d, "auth.password")}</label>
                <input id="password" name="password" type="password" required className="input" autoComplete="current-password" />
              </div>
            </FormShell>
          </div>
        </div>
        <div className="mt-4 text-center text-xs muted">
          <Link href="/" className="link">{tr(d, "nav.home")}</Link>
        </div>
      </div>
    </div>
  );
}
