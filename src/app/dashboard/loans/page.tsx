import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fmtDate } from "@/lib/utils";
import { EmptyState, PageTitle, StatusBadge } from "@/components/ui";

export default async function LoansPage() {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);

  const loans = await prisma.loanApplication.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { disbursements: true }
  });

  return (
    <>
      <PageTitle
        title={tr(d, "dashboard.myLoans")}
        actions={
          <Link href="/dashboard/loans/new" className="btn-primary">
            <Plus size={15} /> {tr(d, "dashboard.newLoan")}
          </Link>
        }
      />

      {loans.length === 0 ? (
        <EmptyState
          title={tr(d, "dashboard.noLoans")}
          description={tr(d, "landing.loansDesc")}
          action={<Link href="/dashboard/loans/new" className="btn-primary btn-sm">{tr(d, "dashboard.newLoan")}</Link>}
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="table-wrap border-0">
            <table className="table">
              <thead>
                <tr>
                  <th>{tr(d, "dashboard.loanReference")}</th>
                  <th className="text-right">{tr(d, "dashboard.loanAmount")}</th>
                  <th className="text-right">{tr(d, "dashboard.loanDuration")}</th>
                  <th className="text-right">{tr(d, "simulator.monthly")}</th>
                  <th>{tr(d, "common.date")}</th>
                  <th>{tr(d, "dashboard.loanStatus")}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {loans.map((l) => (
                  <tr key={l.id}>
                    <td className="font-medium">{l.reference}</td>
                    <td className="text-right tabular-nums">{formatMoney(l.amountCents, locale)}</td>
                    <td className="text-right">{l.months}</td>
                    <td className="text-right tabular-nums">{l.monthlyPaymentCents ? formatMoney(l.monthlyPaymentCents, locale) : "—"}</td>
                    <td className="whitespace-nowrap muted">{fmtDate(l.createdAt, locale)}</td>
                    <td><StatusBadge status={l.status} dict={d} /></td>
                    <td className="text-right">
                      <Link href={`/dashboard/loans/${l.id}`} className="btn-secondary btn-sm">
                        {tr(d, "common.view")} <ArrowRight size={13} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
