import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fmtDateTime } from "@/lib/utils";
import { Alert, PageTitle, StatusBadge } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { disbursementAction } from "@/app/admin/actions";

export default async function AdminDisbursements() {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  if (!can(admin, "disbursements.view")) return <Alert kind="error">{tr(d, "admin.noAccess")}</Alert>;

  const items = await prisma.disbursement.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { loan: true, user: true }
  });

  const canAuthorize = can(admin, "disbursements.authorize");
  const canExecute = can(admin, "disbursements.execute");

  return (
    <>
      <PageTitle title={tr(d, "admin.disbursements")} subtitle={tr(d, "common.testDisclaimer")} />
      <div className="card overflow-hidden">
        <div className="table-wrap border-0">
          <table className="table">
            <thead>
              <tr>
                <th>Référence</th>
                <th>{tr(d, "admin.client")}</th>
                <th>{tr(d, "dashboard.loanReference")}</th>
                <th className="text-right">Montant</th>
                <th>Destination</th>
                <th>{tr(d, "common.status")}</th>
                <th>{tr(d, "common.date")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((ds) => (
                <tr key={ds.id}>
                  <td className="font-medium">{ds.reference}</td>
                  <td>{ds.user.firstName} {ds.user.lastName}</td>
                  <td><Link href={`/admin/loans/${ds.loanId}`} className="link">{ds.loan.reference}</Link></td>
                  <td className="text-right tabular-nums">{formatMoney(ds.amountCents, locale)}</td>
                  <td className="text-xs muted">{ds.destination}</td>
                  <td><StatusBadge status={ds.status} dict={d} /></td>
                  <td className="whitespace-nowrap muted">{fmtDateTime(ds.createdAt, locale)}</td>
                  <td className="text-right">
                    <div className="flex justify-end gap-2">
                      {ds.status === "PENDING" && canAuthorize ? (
                        <FormShell action={disbursementAction} submitLabel={tr(d, "admin.authorizeDisbursement")} submitClassName="btn-primary btn-sm" confirm={{ title: tr(d, "confirm.authorizeDisbursement.title"), body: tr(d, "confirm.authorizeDisbursement.body"), danger: false }}>
                          <input type="hidden" name="disbursementId" value={ds.id} />
                          <input type="hidden" name="action" value="authorize" />
                        </FormShell>
                      ) : null}
                      {ds.status === "AUTHORIZED" && canExecute ? (
                        <FormShell action={disbursementAction} submitLabel={tr(d, "admin.executeDisbursement")} submitClassName="btn-primary btn-sm" confirm={{ title: tr(d, "confirm.executeDisbursement.title"), body: tr(d, "confirm.executeDisbursement.body"), danger: false }}>
                          <input type="hidden" name="disbursementId" value={ds.id} />
                          <input type="hidden" name="action" value="execute" />
                        </FormShell>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
