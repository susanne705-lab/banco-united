import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fmtDate } from "@/lib/utils";
import { Alert, PageTitle, StatusBadge, StatTile } from "@/components/ui";
import { refreshOverdueAction } from "@/app/admin/actions";
import SubmitButton from "@/components/SubmitButton";

export default async function AdminRepayments() {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  if (!can(admin, "repayments.view")) return <Alert kind="error">{tr(d, "admin.noAccess")}</Alert>;

  const payments = await prisma.loanPayment.findMany({
    orderBy: [{ dueDate: "asc" }],
    take: 200,
    include: { schedule: { include: { loan: { include: { user: true } } } } }
  });

  const overdue = payments.filter((p) => p.status !== "SUCCEEDED" && p.dueDate < new Date());
  const succeeded = payments.filter((p) => p.status === "SUCCEEDED");
  const totalCollected = succeeded.reduce((s, p) => s + p.paymentCents, 0);
  const totalLate = overdue.reduce((s, p) => s + p.paymentCents, 0);

  return (
    <>
      <PageTitle
        title={tr(d, "admin.repayments")}
        actions={
          can(admin, "repayments.manage") ? (
            <form action={refreshOverdueAction}>
              <SubmitButton className="btn-secondary btn-sm">Actualiser les retards</SubmitButton>
            </form>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label={tr(d, "admin.statRepayments")} value={formatMoney(totalCollected, locale)} tone="green" />
        <StatTile label={tr(d, "admin.statOverdue")} value={`${overdue.length}`} tone={overdue.length ? "red" : "neutral"} />
        <StatTile label="Montant en retard" value={formatMoney(totalLate, locale)} tone={overdue.length ? "red" : "neutral"} />
      </div>

      <div className="card mt-6 overflow-hidden">
        <div className="table-wrap border-0 max-h-[620px] overflow-y-auto">
          <table className="table">
            <thead>
              <tr>
                <th>{tr(d, "dashboard.loanReference")}</th>
                <th>{tr(d, "admin.client")}</th>
                <th>{tr(d, "simulator.number")}</th>
                <th>{tr(d, "simulator.dueDate")}</th>
                <th className="text-right">{tr(d, "simulator.payment")}</th>
                <th>{tr(d, "common.status")}</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="tabular-nums">
                  <td><Link href={`/admin/loans/${p.schedule.loanId}`} className="link">{p.schedule.loan.reference}</Link></td>
                  <td>{p.schedule.loan.user.firstName} {p.schedule.loan.user.lastName}</td>
                  <td className="muted">{p.number}</td>
                  <td className="whitespace-nowrap">{fmtDate(p.dueDate, locale)}</td>
                  <td className="text-right">{formatMoney(p.paymentCents, locale)}</td>
                  <td><StatusBadge status={p.status} dict={d} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
