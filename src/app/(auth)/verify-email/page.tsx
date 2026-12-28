import Link from "next/link";
import { redirect } from "next/navigation";
import FormShell from "@/components/FormShell";
import { sendEmailCodeAction, verifyEmailAction } from "@/app/auth-actions";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary, getLocale, tr } from "@/lib/i18n";

export const metadata = { title: "Vérification de l'email" };

export default async function VerifyEmailPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // Sans configuration SMTP, l'email n'est pas réellement envoyé : on affiche le code
  // pour que la vérification reste possible (installation de démonstration).
  let testCode: string | null = null;
  if (!user.emailVerifiedAt && !process.env.SMTP_HOST) {
    const mail = await prisma.emailOutbox.findFirst({
      where: { to: user.email, template: "verify" },
      orderBy: { createdAt: "desc" }
    });
    const match = mail?.body.match(/\b(\d{6})\b/);
    if (mail && match && Date.now() - mail.createdAt.getTime() < 15 * 60 * 1000) testCode = match[1];
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">{tr(d, "auth.verifyEmailTitle")}</h1>
      <p className="mt-1.5 text-sm muted">{tr(d, "auth.verifyEmailDesc")}</p>

      {user.emailVerifiedAt ? (
        <div className="mt-8 space-y-4">
          <div className="rounded-xl border border-emerald-300/50 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {tr(d, "auth.emailVerified")}
          </div>
          <Link href="/dashboard" className="btn-primary w-full">{tr(d, "nav.dashboard")}</Link>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {testCode ? (
            <div className="rounded-xl border border-electric/30 bg-electric-50 px-4 py-3 text-xs text-electric-700 dark:bg-electric/10 dark:text-electric-100">
              <div className="font-semibold">{tr(d, "common.envTest")}</div>
              <p className="mt-1">{tr(d, "auth.testCodeHint")}</p>
              <code className="mt-1 block font-mono text-lg tracking-[0.3em]">{testCode}</code>
            </div>
          ) : null}
          <FormShell action={sendEmailCodeAction} submitLabel={tr(d, "auth.sendCode")} submitClassName="btn-secondary w-full">
            <p className="text-sm muted">{user.email}</p>
          </FormShell>
          <FormShell action={verifyEmailAction} submitLabel={tr(d, "auth.verify")}>
            <div>
              <label className="label" htmlFor="code">{tr(d, "auth.code")}</label>
              <input id="code" name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} required className="input tracking-[0.4em] text-center text-lg" />
            </div>
          </FormShell>
          <Link href="/dashboard" className="block text-center text-sm link">{tr(d, "nav.dashboard")}</Link>
        </div>
      )}
    </div>
  );
}
