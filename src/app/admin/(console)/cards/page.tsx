import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fmtDate } from "@/lib/utils";
import { Alert, PageTitle, StatusBadge } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { adminCardAction } from "@/app/admin/actions";

export default async function AdminCards() {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  if (!can(admin, "cards.view")) return <Alert kind="error">{tr(d, "admin.noAccess")}</Alert>;

  const cards = await prisma.virtualCard.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: true, transactions: { orderBy: { createdAt: "desc" }, take: 3 } }
  });
  const canManage = can(admin, "cards.manage");

  return (
    <>
      <PageTitle title={tr(d, "admin.cards")} subtitle={`${cards.length} ${tr(d, "common.total").toLowerCase()}`} />
      <div className="card overflow-hidden">
        <div className="table-wrap border-0">
          <table className="table">
            <thead>
              <tr>
                <th>{tr(d, "admin.client")}</th>
                <th>Type</th>
                <th>Masque</th>
                <th className="text-right">Plafond mensuel</th>
                <th className="text-right">Frais</th>
                <th>{tr(d, "common.status")}</th>
                <th>{tr(d, "common.date")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {cards.map((c) => (
                <tr key={c.id}>
                  <td>{c.user.firstName} {c.user.lastName}</td>
                  <td>{c.tier}</td>
                  <td className="font-mono text-xs">{c.maskNumber}</td>
                  <td className="text-right tabular-nums">{formatMoney(c.monthlyLimitCents, locale)}</td>
                  <td className="text-right tabular-nums">{formatMoney(c.feeCents, locale)}</td>
                  <td><StatusBadge status={c.status} dict={d} /></td>
                  <td className="whitespace-nowrap muted">{fmtDate(c.createdAt, locale)}</td>
                  <td className="text-right">
                    {canManage ? (
                      <div className="flex justify-end gap-2">
                        {c.status === "ACTIVE" ? (
                          <FormShell action={adminCardAction} submitLabel={tr(d, "dashboard.cardBlock")} submitClassName="btn-danger btn-sm" confirm={{ title: tr(d, "confirm.blockCard.title"), body: tr(d, "confirm.blockCard.body"), danger: true }}>
                            <input type="hidden" name="cardId" value={c.id} />
                            <input type="hidden" name="action" value="block" />
                          </FormShell>
                        ) : null}
                        {c.status === "BLOCKED" ? (
                          <FormShell action={adminCardAction} submitLabel={tr(d, "dashboard.cardUnblock")} submitClassName="btn-secondary btn-sm">
                            <input type="hidden" name="cardId" value={c.id} />
                            <input type="hidden" name="action" value="unblock" />
                          </FormShell>
                        ) : null}
                      </div>
                    ) : null}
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
