import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fmtDate } from "@/lib/utils";
import { EmptyState, PageTitle, StatusBadge, Alert } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { payInstalmentAction } from "@/app/dashboard/actions";

export default async function RepaymentsPage() {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);

  const payments = await prisma.loanPayment.findMany({
    where: { schedule: { loan: { userId: user.id } } },
    orderBy: { dueDate: "asc" },
    include: { schedule: { include: { loan: true } }, method: true }
  });

  const pending = payments.filter((p) => p.status !== "SUCCEEDED");
  const done = payments.filter((p) => p.status === "SUCCEEDED");
  const overdue = pending.filter((p) => p.dueDate < new Date());

  const methods = await prisma.paymentMethod.findMany({ where: { userId: user.id, status: "VERIFIED" } });
  const totalPaid = done.reduce((s, p) => s + p.paymentCents, 0);
  const totalRemaining = pending.reduce((s, p) => s + p.paymentCents, 0);

  return (
    <>
      <PageTitle
        title={tr(d, "dashboard.repayments")}
        subtitle={`${tr(d, "dashboard.remainingPrincipal")} : ${formatMoney(totalRemaining, locale)}`}
      />

      {overdue.length > 0 ? (
        <div className="mb-5">
          <Alert kind="error">
            {tr(d, "status.OVERDUE")} — {overdue.length} × {tr(d, "common.month")}. {tr(d, "landing.faqA3")}
          </Alert>
        </div>
      ) : null}

      {payments.length === 0 ? (
        <EmptyState title={tr(d, "dashboard.noPayments")} />
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2">
            <div className="card p-5">
              <div className="text-xs uppercase tracking-wide muted">{tr(d, "admin.statRepayments")}</div>
              <div className="mt-1 text-2xl font-bold tabular-nums">{formatMoney(totalPaid, locale)}</div>
              <div className="mt-1 text-xs muted">{done.length} {tr(d, "common.month")}</div>
            </div>
            <div className="card p-5">
              <div className="text-xs uppercase tracking-wide muted">{tr(d, "dashboard.remainingPrincipal")}</div>
              <div className="mt-1 text-2xl font-bold tabular-nums">{formatMoney(totalRemaining, locale)}</div>
              <div className="mt-1 text-xs muted">{pending.length} {tr(d, "common.month")}</div>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="border-b border-default px-5 py-4 text-sm font-bold">{tr(d, "dashboard.schedule")}</div>
            <div className="table-wrap border-0">
              <table className="table">
                <thead>
                  <tr>
                    <th>{tr(d, "dashboard.loanReference")}</th>
                    <th>{tr(d, "simulator.number")}</th>
                    <th>{tr(d, "simulator.dueDate")}</th>
                    <th className="text-right">{tr(d, "simulator.payment")}</th>
                    <th>{tr(d, "common.status")}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="tabular-nums">
                      <td>
                        <Link href={`/dashboard/loans/${p.schedule.loanId}`} className="link">{p.schedule.loan.reference}</Link>
                      </td>
                      <td className="muted">{p.number}</td>
                      <td className="whitespace-nowrap">{fmtDate(p.dueDate, locale)}</td>
                      <td className="text-right font-medium">{formatMoney(p.paymentCents, locale)}</td>
                      <td>
                        <StatusBadge status={p.status} dict={d} />
                        {p.failureReason ? <div className="mt-1 text-[11px] text-rose-600">{p.failureReason}</div> : null}
                      </td>
                      <td className="text-right">
                        {p.status !== "SUCCEEDED" ? (
                          methods.length === 0 ? (
                            <Link href="/dashboard/accounts" className="btn-secondary btn-sm">{tr(d, "dashboard.addMethod")}</Link>
                          ) : (
                            <div className="inline-block w-36">
                              <FormShell action={payInstalmentAction} submitLabel={tr(d, "dashboard.payNow")} submitClassName="btn-primary btn-sm w-full" confirm={{ title: tr(d, "confirm.payInstalment.title"), body: tr(d, "confirm.payInstalment.body"), danger: false }}>
                                <input type="hidden" name="paymentId" value={p.id} />
                              </FormShell>
                            </div>
                          )
                        ) : (
                          <span className="text-xs muted">{p.paidAt ? fmtDate(p.paidAt, locale) : "—"}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </>
  );
}
