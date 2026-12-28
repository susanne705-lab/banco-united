import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fmtDate } from "@/lib/utils";
import { EmptyState, PageTitle, StatusBadge } from "@/components/ui";

export default async function SchedulePage() {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);

  const payments = await prisma.loanPayment.findMany({
    where: { schedule: { loan: { userId: user.id } } },
    orderBy: [{ dueDate: "asc" }],
    include: { schedule: { include: { loan: true } } }
  });

  const upcoming = payments.filter((p) => p.status !== "SUCCEEDED");

  return (
    <>
      <PageTitle title={tr(d, "dashboard.schedule")} subtitle={tr(d, "landing.loansPoint3")} />
      {payments.length === 0 ? (
        <EmptyState title={tr(d, "dashboard.noPayments")} description={tr(d, "dashboard.noLoans")} />
      ) : (
        <div className="card overflow-hidden">
          <div className="table-wrap border-0">
            <table className="table">
              <thead>
                <tr>
                  <th>{tr(d, "simulator.number")}</th>
                  <th>{tr(d, "simulator.dueDate")}</th>
                  <th>{tr(d, "dashboard.loanReference")}</th>
                  <th className="text-right">{tr(d, "simulator.payment")}</th>
                  <th className="text-right">{tr(d, "simulator.interest")}</th>
                  <th className="text-right">{tr(d, "simulator.principal")}</th>
                  <th className="text-right">{tr(d, "simulator.balance")}</th>
                  <th>{tr(d, "common.status")}</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="tabular-nums">
                    <td className="muted">{p.number}</td>
                    <td className="whitespace-nowrap">{fmtDate(p.dueDate, locale)}</td>
                    <td>
                      <Link href={`/dashboard/loans/${p.schedule.loanId}`} className="link">{p.schedule.loan.reference}</Link>
                    </td>
                    <td className="text-right font-medium">{formatMoney(p.paymentCents, locale)}</td>
                    <td className="text-right">{formatMoney(p.interestCents, locale)}</td>
                    <td className="text-right">{formatMoney(p.principalCents, locale)}</td>
                    <td className="text-right">{formatMoney(p.balanceCents, locale)}</td>
                    <td><StatusBadge status={p.status} dict={d} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {upcoming.length > 0 ? (
        <p className="mt-4 text-xs muted">
          {upcoming.length} {tr(d, "common.month")} · {tr(d, "dashboard.nextPayment")} {formatMoney(upcoming[0].paymentCents, locale)} — {fmtDate(upcoming[0].dueDate, locale)}
        </p>
      ) : null}
    </>
  );
}
