import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fmtDate } from "@/lib/utils";
import { EmptyState, PageTitle, StatusBadge, StatTile } from "@/components/ui";
import FormShell from "@/components/FormShell";
import {
  addPaymentMethodAction,
  deleteMethodAction,
  depositAction,
  setPrimaryMethodAction,
  verifyPaymentMethodAction
} from "@/app/dashboard/actions";

export default async function AccountsPage() {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);

  const [accounts, methods] = await Promise.all([
    prisma.account.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
    prisma.paymentMethod.findMany({ where: { userId: user.id }, orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }] })
  ]);

  const totalBalance = accounts.reduce((s, a) => s + a.balanceCents, 0);

  return (
    <>
      <PageTitle title={tr(d, "dashboard.accounts")} subtitle={tr(d, "dashboard.availableBalance")} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label={tr(d, "dashboard.availableBalance")} value={formatMoney(totalBalance, locale)} tone="blue" />
        <StatTile label={tr(d, "dashboard.accounts")} value={String(accounts.length)} />
        <StatTile label={tr(d, "dashboard.addMethod")} value={String(methods.length)} />
      </div>

      {accounts.length > 0 ? (
        <div className="card mt-6 overflow-hidden">
          <div className="border-b border-default px-5 py-4 text-sm font-bold">{tr(d, "dashboard.accounts")}</div>
          <div className="table-wrap border-0">
            <table className="table">
              <thead>
                <tr>
                  <th>Libellé</th>
                  <th>Type</th>
                  <th className="text-right">Solde</th>
                  <th>{tr(d, "common.date")}</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((a) => (
                  <tr key={a.id}>
                    <td className="font-medium">{a.label}</td>
                    <td className="muted">{a.kind}</td>
                    <td className="text-right font-semibold tabular-nums">{formatMoney(a.balanceCents, locale)}</td>
                    <td className="muted">{fmtDate(a.createdAt, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <div className="mt-6 card p-6">
        <h2 className="text-sm font-bold">{tr(d, "dashboard.depositTitle")}</h2>
        <p className="mt-1 text-xs muted">{tr(d, "dashboard.depositBody")}</p>
        <div className="mt-4">
          {methods.filter((m) => m.status === "VERIFIED").length === 0 ? (
            <p className="text-xs muted">{tr(d, "errors.methodNotVerified")}</p>
          ) : (
            <FormShell
              action={depositAction}
              submitLabel={tr(d, "dashboard.depositSubmit")}
              submitClassName="btn-primary"
              confirm={{ title: tr(d, "confirm.deposit.title"), body: tr(d, "confirm.deposit.body"), danger: false }}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="depositAmount">{tr(d, "dashboard.depositAmount")}</label>
                  <input id="depositAmount" name="amount" type="number" min={10} step={1} required className="input" placeholder="265" />
                </div>
                <div>
                  <label className="label" htmlFor="depositMethodId">{tr(d, "dashboard.methodLabel")}</label>
                  <select id="depositMethodId" name="methodId" required className="select">
                    {methods
                      .filter((m) => m.status === "VERIFIED")
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label} · {m.type} · •••• {m.last4}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            </FormShell>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="card p-6">
          <h2 className="text-sm font-bold">{tr(d, "dashboard.addMethod")}</h2>
          <p className="mt-1 text-xs muted">{tr(d, "landing.sec3")}</p>
          <div className="mt-4">
            <FormShell action={addPaymentMethodAction} submitLabel={tr(d, "dashboard.addMethod")}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="type">{tr(d, "dashboard.methodType")}</label>
                  <select id="type" name="type" className="select" defaultValue="BANK_ACCOUNT">
                    <option value="BANK_ACCOUNT">Compte bancaire</option>
                    <option value="CARD">Carte</option>
                    <option value="WALLET">Portefeuille</option>
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="label">{tr(d, "dashboard.methodLabel")}</label>
                  <input id="label" name="label" required maxLength={80} className="input" placeholder="Mon compte principal" />
                </div>
                <div>
                  <label className="label" htmlFor="holder">{tr(d, "dashboard.methodHolder")}</label>
                  <input id="holder" name="holder" className="input" defaultValue={`${user.firstName} ${user.lastName}`} />
                </div>
                <div>
                  <label className="label" htmlFor="number">{tr(d, "dashboard.methodNumber")}</label>
                  <input id="number" name="number" required inputMode="numeric" className="input" placeholder="FR76 •••• •••• 1234" />
                </div>
              </div>
            </FormShell>
          </div>
        </div>

        <div className="space-y-4">
          {methods.length === 0 ? (
            <EmptyState title={tr(d, "common.empty")} description={tr(d, "landing.sec3")} />
          ) : (
            methods.map((m) => (
              <div key={m.id} className="card p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold">{m.label}</div>
                    <div className="mt-0.5 text-xs muted">
                      {m.type} · •••• {m.last4} · {m.country}
                    </div>
                  </div>
                  <StatusBadge status={m.status} dict={d} />
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {m.status === "PENDING_VERIFICATION" ? (
                    <FormShell action={verifyPaymentMethodAction} submitLabel={tr(d, "dashboard.methodVerify")} submitClassName="btn-primary btn-sm">
                      <input type="hidden" name="methodId" value={m.id} />
                    </FormShell>
                  ) : null}
                  {!m.isPrimary ? (
                    <FormShell action={setPrimaryMethodAction} submitLabel={tr(d, "dashboard.methodPrimary")} submitClassName="btn-secondary btn-sm">
                      <input type="hidden" name="methodId" value={m.id} />
                    </FormShell>
                  ) : (
                    <span className="badge bg-electric-50 text-electric-700 dark:bg-electric/15 dark:text-electric-100">{tr(d, "dashboard.methodPrimary")}</span>
                  )}
                  <FormShell action={deleteMethodAction} submitLabel={tr(d, "dashboard.methodDelete")} submitClassName="btn-ghost btn-sm" confirm={{ title: tr(d, "confirm.deleteMethod.title"), body: tr(d, "confirm.deleteMethod.body"), danger: true }}>
                    <input type="hidden" name="methodId" value={m.id} />
                  </FormShell>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
