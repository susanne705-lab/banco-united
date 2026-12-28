import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fmtDate } from "@/lib/utils";
import { Alert, PageTitle, StatusBadge } from "@/components/ui";

const FILTERS = ["ALL", "SUBMITTED", "UNDER_REVIEW", "DOCUMENTS_REQUESTED", "APPROVED", "PENDING_SIGNATURE", "READY_FOR_DISBURSEMENT", "IN_REPAYMENT", "OVERDUE", "REPAID", "REJECTED"];

export default async function AdminLoans({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  if (!can(admin, "loans.view")) return <Alert kind="error">{tr(d, "admin.noAccess")}</Alert>;
  const sp = await searchParams;
  const status = sp.status && FILTERS.includes(sp.status) ? sp.status : "ALL";

  const loans = await prisma.loanApplication.findMany({
    where: status === "ALL" ? {} : { status: status as never },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { user: true }
  });

  return (
    <>
      <PageTitle title={tr(d, "admin.loans")} subtitle={`${loans.length} ${tr(d, "common.total").toLowerCase()}`} />

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={f === "ALL" ? "/admin/loans" : `/admin/loans?status=${f}`}
            className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${status === f ? "border-electric bg-electric-50 text-electric-700" : "border-default muted"}`}
          >
            {f === "ALL" ? tr(d, "common.all") : tr(d, `status.${f}`)}
          </Link>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="table-wrap border-0">
          <table className="table">
            <thead>
              <tr>
                <th>{tr(d, "dashboard.loanReference")}</th>
                <th>{tr(d, "admin.client")}</th>
                <th className="text-right">{tr(d, "dashboard.loanAmount")}</th>
                <th className="text-right">{tr(d, "dashboard.loanDuration")}</th>
                <th className="text-right">{tr(d, "simulator.monthly")}</th>
                <th>{tr(d, "common.status")}</th>
                <th>{tr(d, "common.date")}</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((l) => (
                <tr key={l.id}>
                  <td className="font-medium"><Link href={`/admin/loans/${l.id}`} className="link">{l.reference}</Link></td>
                  <td>{l.user.firstName} {l.user.lastName}</td>
                  <td className="text-right tabular-nums">{formatMoney(l.amountCents, locale)}</td>
                  <td className="text-right">{l.months}</td>
                  <td className="text-right tabular-nums">{l.monthlyPaymentCents ? formatMoney(l.monthlyPaymentCents, locale) : "—"}</td>
                  <td><StatusBadge status={l.status} dict={d} /></td>
                  <td className="whitespace-nowrap muted">{fmtDate(l.createdAt, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
