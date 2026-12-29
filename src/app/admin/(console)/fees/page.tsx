import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fmtDate, fmtDateTime } from "@/lib/utils";
import { Alert, PageTitle, StatTile, StatusBadge } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { markInvoicePaidAction } from "@/app/admin/actions";

export default async function AdminFees() {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  if (!can(admin, "fees.view")) return <Alert kind="error">{tr(d, "admin.noAccess")}</Alert>;

  const [invoices, fees, definitions] = await Promise.all([
    prisma.invoice.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { user: true, fees: true } }),
    prisma.fee.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { user: true, loan: { select: { reference: true, id: true } } } }),
    prisma.feeDefinition.findMany({ orderBy: { key: "asc" } })
  ]);
  const canManage = can(admin, "fees.manage");
  const paidFees = fees.filter((f) => f.status === "PAID");
  const dueFees = fees.filter((f) => f.status === "DUE");
  const paidTotal = paidFees.reduce((sum, f) => sum + f.amountCents, 0);
  const dueTotal = dueFees.reduce((sum, f) => sum + f.amountCents, 0);

  return (
    <>
      <PageTitle title={tr(d, "admin.fees")} subtitle={tr(d, "landing.faqA3")} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatTile
          label={tr(d, "admin.feesCollected")}
          value={formatMoney(paidTotal, locale)}
          hint={`${paidFees.length} ${tr(d, "admin.feesPaidCount")}`}
          tone="green"
        />
        <StatTile
          label={tr(d, "admin.feesPending")}
          value={formatMoney(dueTotal, locale)}
          hint={`${dueFees.length} ${tr(d, "common.total").toLowerCase()}`}
          tone={dueFees.length ? "amber" : "neutral"}
        />
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-default px-5 py-4 text-sm font-bold">{tr(d, "admin.invoices")}</div>
        <div className="table-wrap border-0">
          <table className="table">
            <thead>
              <tr>
                <th>N°</th>
                <th>{tr(d, "admin.client")}</th>
                <th className="text-right">Montant</th>
                <th>{tr(d, "common.status")}</th>
                <th>{tr(d, "common.date")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="font-medium">{inv.number}</td>
                  <td>{inv.user.firstName} {inv.user.lastName}</td>
                  <td className="text-right tabular-nums">{formatMoney(inv.amountCents, locale)}</td>
                  <td><StatusBadge status={inv.status} dict={d} /></td>
                  <td className="whitespace-nowrap muted">{fmtDate(inv.createdAt, locale)}</td>
                  <td className="text-right">
                    {canManage && inv.status !== "PAID" ? (
                      <div className="inline-block">
                        <FormShell action={markInvoicePaidAction} submitLabel={tr(d, "status.PAID")} submitClassName="btn-secondary btn-sm" confirm={{ title: tr(d, "confirm.markInvoicePaid.title"), body: tr(d, "confirm.markInvoicePaid.body"), danger: false }}>
                          <input type="hidden" name="invoiceId" value={inv.id} />
                        </FormShell>
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card mt-6 overflow-hidden">
        <div className="border-b border-default px-5 py-4 text-sm font-bold">{tr(d, "admin.fees")}</div>
        <div className="table-wrap border-0">
          <table className="table">
            <thead>
              <tr>
                <th>Référence</th>
                <th>{tr(d, "admin.client")}</th>
                <th>{tr(d, "admin.feeFile")}</th>
                <th>Libellé</th>
                <th className="text-right">Montant</th>
                <th>{tr(d, "common.status")}</th>
                <th>{tr(d, "admin.feeDueDate")}</th>
                <th>{tr(d, "admin.feePaidAt")}</th>
              </tr>
            </thead>
            <tbody>
              {fees.map((f) => (
                <tr key={f.id}>
                  <td className="text-xs">{f.reference}</td>
                  <td>{f.user.firstName} {f.user.lastName}</td>
                  <td className="text-xs">
                    {f.loan ? (
                      <a href={`/admin/loans/${f.loan.id}`} className="link font-medium">{f.loan.reference}</a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>{f.label}</td>
                  <td className="text-right tabular-nums">{formatMoney(f.amountCents, locale)}</td>
                  <td><StatusBadge status={f.status} dict={d} /></td>
                  <td className="whitespace-nowrap text-xs muted">{f.dueDate ? fmtDate(f.dueDate, locale) : "—"}</td>
                  <td className="whitespace-nowrap text-xs">{f.paidAt ? fmtDateTime(f.paidAt, locale) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card mt-6 p-5">
        <h2 className="text-sm font-bold">{tr(d, "admin.feeSettings")}</h2>
        <div className="table-wrap mt-3 border-0">
          <table className="table">
            <thead>
              <tr>
                <th>Clé</th>
                <th>Libellé</th>
                <th className="text-right">Montant</th>
              </tr>
            </thead>
            <tbody>
              {definitions.map((def) => (
                <tr key={def.id}>
                  <td className="text-xs">{def.key}</td>
                  <td>{def.label}</td>
                  <td className="text-right tabular-nums">{def.percentageBps > 0 ? `${(def.percentageBps / 100).toFixed(2).replace(/\.00$/, "")} %` : formatMoney(def.amountCents, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs muted">Les frais se modifient dans {tr(d, "admin.settings")}.</p>
      </div>
    </>
  );
}
