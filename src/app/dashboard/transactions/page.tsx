import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fmtDateTime } from "@/lib/utils";
import { EmptyState, PageTitle } from "@/components/ui";

export default async function TransactionsPage() {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);

  const entries = await prisma.ledgerEntry.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 200
  });

  return (
    <>
      <PageTitle title={tr(d, "dashboard.transactions")} subtitle={tr(d, "dashboard.accountActivity")} />
      {entries.length === 0 ? (
        <EmptyState title={tr(d, "common.empty")} />
      ) : (
        <div className="card overflow-hidden">
          <div className="table-wrap border-0">
            <table className="table">
              <thead>
                <tr>
                  <th>{tr(d, "common.date")}</th>
                  <th>Libellé</th>
                  <th>Référence</th>
                  <th className="text-right">{tr(d, "common.amount")}</th>
                  <th className="text-right">Solde</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id} className="tabular-nums">
                    <td className="whitespace-nowrap muted">{fmtDateTime(e.createdAt, locale)}</td>
                    <td>{e.label}</td>
                    <td className="muted text-xs">{e.reference ?? "—"}</td>
                    <td className={`text-right font-semibold ${e.type === "DEBIT" ? "text-rose-600" : "text-emerald-600"}`}>
                      {e.type === "DEBIT" ? "−" : "+"} {formatMoney(e.amountCents, locale)}
                    </td>
                    <td className="text-right">{formatMoney(e.balanceAfterCents, locale)}</td>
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
