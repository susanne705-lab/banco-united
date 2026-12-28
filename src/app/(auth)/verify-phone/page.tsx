import Link from "next/link";
import { redirect } from "next/navigation";
import FormShell from "@/components/FormShell";
import { sendPhoneCodeAction, verifyPhoneAction } from "@/app/auth-actions";
import { getCurrentUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";

export const metadata = { title: "Vérification du téléphone" };

export default async function VerifyPhonePage() {
  const locale = await getLocale();
  const d = getDictionary(locale);
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">{tr(d, "auth.phoneTitle")}</h1>
      <p className="mt-1.5 text-sm muted">{tr(d, "auth.phoneDesc")}</p>

      {user.phoneVerifiedAt ? (
        <div className="mt-8 space-y-4">
          <div className="rounded-xl border border-emerald-300/50 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {tr(d, "auth.phoneVerified")}
          </div>
          <Link href="/dashboard" className="btn-primary w-full">{tr(d, "nav.dashboard")}</Link>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          <FormShell action={sendPhoneCodeAction} submitLabel={tr(d, "auth.sendCode")} submitClassName="btn-secondary w-full">
            <p className="text-sm muted">{user.phone ?? "—"}</p>
          </FormShell>
          <FormShell action={verifyPhoneAction} submitLabel={tr(d, "auth.verify")}>
            <div>
              <label className="label" htmlFor="code">{tr(d, "auth.code")}</label>
              <input id="code" name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} required className="input tracking-[0.4em] text-center text-lg" />
            </div>
          </FormShell>
        </div>
      )}
    </div>
  );
}
