import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { formatMoney, centsToEuros } from "@/lib/money";
import { fmtDateTime } from "@/lib/utils";
import { PageTitle, StatTile, StatusBadge } from "@/components/ui";
import { BarChart } from "@/components/Charts";

export default async function AdminHome() {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  const perms = new Set<string>();
  for (const p of ["stats.view", "loans.view", "disbursements.view", "repayments.view", "fees.view", "audit.view"] as const) {
    if (can(admin, p)) perms.add(p);
  }

  const [
    clients,
    clientsVerified,
    applications,
    pending,
    approved,
    rejected,
    disbursedAgg,
    repaymentsAgg,
    overdueCount,
    cards,
    cardTx,
    feesAgg,
    recentLoans,
    auditTail
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { kycLevel: { gte: 2 } } }),
    prisma.loanApplication.count(),
    prisma.loanApplication.count({ where: { status: { in: ["SUBMITTED", "UNDER_REVIEW", "DOCUMENTS_REQUESTED"] } } }),
    prisma.loanApplication.count({ where: { status: { in: ["APPROVED", "PENDING_SIGNATURE", "READY_FOR_DISBURSEMENT", "DISBURSED", "IN_REPAYMENT", "REPAID"] } } }),
    prisma.loanApplication.count({ where: { status: "REJECTED" } }),
    prisma.disbursement.aggregate({ where: { status: "SUCCEEDED" }, _sum: { amountCents: true } }),
    prisma.loanPayment.aggregate({ where: { status: "SUCCEEDED" }, _sum: { paymentCents: true } }),
    prisma.loanPayment.count({ where: { status: { in: ["PENDING", "FAILED"] }, dueDate: { lt: new Date() } } }),
    prisma.virtualCard.count(),
    prisma.cardTransaction.count(),
    prisma.fee.aggregate({ where: { status: "PAID" }, _sum: { amountCents: true } }),
    prisma.loanApplication.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { user: true } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 10 })
  ]);

  const disbursedCents = disbursedAgg._sum.amountCents ?? 0;
  const repaymentsCents = repaymentsAgg._sum.paymentCents ?? 0;
  const feesCents = feesAgg._sum.amountCents ?? 0;

  const monthly = await Promise.all(
    Array.from({ length: 6 }, async (_, idx) => {
      const i = 5 - idx;
      const now = new Date();
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i + 1, 1));
      const n = await prisma.loanApplication.count({ where: { createdAt: { gte: start, lt: end } } });
      return { label: start.toLocaleDateString(locale, { month: "short" }), value: n };
    })
  );

  return (
    <>
      <PageTitle title={tr(d, "admin.console")} subtitle={`${admin.firstName} ${admin.lastName} · ${admin.role.label}`} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label={tr(d, "admin.statClients")} value={String(clients)} />
        <StatTile label={tr(d, "admin.statClientsVerified")} value={String(clientsVerified)} tone="green" />
        <StatTile label={tr(d, "admin.statApplications")} value={String(applications)} tone="blue" />
        <StatTile label={tr(d, "admin.statPending")} value={String(pending)} tone="amber" />
        <StatTile label={tr(d, "admin.statApproved")} value={String(approved)} tone="green" />
        <StatTile label={tr(d, "admin.statRejected")} value={String(rejected)} tone="red" />
        <StatTile label={tr(d, "admin.statDisbursed")} value={formatMoney(disbursedCents, locale)} tone="violet" />
        <StatTile label={tr(d, "admin.statRepayments")} value={formatMoney(repaymentsCents, locale)} tone="blue" />
        <StatTile label={tr(d, "admin.statOverdue")} value={String(overdueCount)} tone={overdueCount ? "red" : "neutral"} />
        <StatTile label={tr(d, "admin.statCards")} value={String(cards)} />
        <StatTile label={tr(d, "admin.statTransactions")} value={String(cardTx)} />
        <StatTile label={tr(d, "admin.statFees")} value={formatMoney(feesCents, locale)} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="text-sm font-bold">{tr(d, "admin.statApplications")} — 6 {tr(d, "common.month")}</h2>
          <div className="mt-6">
            <BarChart data={monthly} height={160} />
          </div>
        </div>
        <div className="card p-5">
          <h2 className="text-sm font-bold">{tr(d, "admin.audit")}</h2>
          <ul className="mt-3 space-y-2.5 text-xs">
            {auditTail.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-2">
                <span>
                  <span className="font-semibold">{a.action}</span>
                  <span className="block muted">{a.entityType} · {fmtDateTime(a.createdAt, locale)}</span>
                </span>
              </li>
            ))}
          </ul>
          {perms.has("audit.view") ? (
            <Link href="/admin/audit" className="mt-4 inline-block text-xs link">{tr(d, "admin.audit")} →</Link>
          ) : null}
        </div>
      </div>

      <div className="card mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-default px-5 py-4">
          <h2 className="text-sm font-bold">{tr(d, "admin.loans")}</h2>
          <Link href="/admin/loans" className="text-xs link">{tr(d, "common.all")} →</Link>
        </div>
        <div className="table-wrap border-0">
          <table className="table">
            <thead>
              <tr>
                <th>{tr(d, "dashboard.loanReference")}</th>
                <th>{tr(d, "admin.client")}</th>
                <th className="text-right">{tr(d, "dashboard.loanAmount")}</th>
                <th>{tr(d, "common.status")}</th>
                <th>{tr(d, "common.date")}</th>
              </tr>
            </thead>
            <tbody>
              {recentLoans.map((l) => (
                <tr key={l.id}>
                  <td className="font-medium">
                    <Link href={`/admin/loans/${l.id}`} className="link">{l.reference}</Link>
                  </td>
                  <td>{l.user.firstName} {l.user.lastName}</td>
                  <td className="text-right tabular-nums">{formatMoney(l.amountCents, locale)}</td>
                  <td><StatusBadge status={l.status} dict={d} /></td>
                  <td className="whitespace-nowrap muted">{fmtDateTime(l.createdAt, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="mt-4 text-xs muted">
        {tr(d, "common.envTest")} — {tr(d, "common.testDisclaimer")} · {Math.round(centsToEuros(disbursedCents))} €
      </p>
    </>
  );
}
