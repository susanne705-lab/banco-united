import Link from "next/link";
import FormShell from "@/components/FormShell";
import { createLoanAction } from "@/app/dashboard/actions";
import { requireUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { getLoanSettings } from "@/lib/loans";
import { formatMoney } from "@/lib/money";
import { PageTitle, Alert } from "@/components/ui";

export default async function NewLoanPage({ searchParams }: { searchParams: Promise<{ amount?: string; months?: string }> }) {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);
  const settings = await getLoanSettings();
  const sp = await searchParams;
  const amount = sp.amount ? Math.round(Number(sp.amount) / 100) : 50000;
  const months = sp.months ? Number(sp.months) : 24;

  return (
    <>
      <PageTitle title={tr(d, "dashboard.newLoan")} subtitle={tr(d, "landing.loansDesc")} />

      {!user.emailVerifiedAt ? (
        <div className="mb-5">
          <Alert kind="warning">
            {tr(d, "errors.kycRequired")} — <Link href="/verify-email" className="underline">{tr(d, "auth.verifyEmailTitle")}</Link>
          </Alert>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="card p-6">
          <FormShell action={createLoanAction} submitLabel={tr(d, "dashboard.loanCreateDraft")}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="amount">{tr(d, "dashboard.loanAmount")} (€)</label>
                <input
                  id="amount"
                  name="amount"
                  type="number"
                  defaultValue={amount}
                  min={settings.minAmountCents / 100}
                  max={settings.maxAmountCents / 100}
                  step={500}
                  required
                  className="input font-semibold"
                />
              </div>
              <div>
                <label className="label" htmlFor="months">{tr(d, "dashboard.loanDuration")}</label>
                <input
                  id="months"
                  name="months"
                  type="number"
                  defaultValue={months}
                  min={settings.minMonths}
                  max={settings.maxMonths}
                  required
                  className="input font-semibold"
                />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="purpose">{tr(d, "dashboard.loanPurpose")}</label>
              <input id="purpose" name="purpose" maxLength={160} className="input" />
            </div>
            <p className="rounded-lg border border-line bg-surface-2 p-3 text-xs muted" role="note">
              {tr(d, "dashboard.loanAssessmentNotice")}
            </p>
            <p className="text-xs muted">
              {tr(d, "simulator.rate")} : {(settings.annualRateBps / 100).toFixed(2)} % — {tr(d, "landing.faqA1")}
            </p>
          </FormShell>
        </div>

        <aside className="space-y-4">
          <div className="card p-5 text-sm">
            <div className="font-bold">{tr(d, "landing.loansTitle")}</div>
            <ul className="mt-3 space-y-2 muted">
              <li>{tr(d, "landing.loansPoint1")}</li>
              <li>{tr(d, "landing.loansPoint2")}</li>
              <li>{tr(d, "landing.loansPoint3")}</li>
              <li>{tr(d, "landing.loansPoint4")}</li>
            </ul>
          </div>
          <Link href="/dashboard/simulator" className="btn-secondary w-full">{tr(d, "simulator.title")}</Link>
          <p className="text-xs muted">
            {tr(d, "simulator.amount")} : {formatMoney(settings.minAmountCents, locale)} – {formatMoney(settings.maxAmountCents, locale)}
          </p>
        </aside>
      </div>
    </>
  );
}
