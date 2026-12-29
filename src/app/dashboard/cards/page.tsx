import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fmtDate, fmtDateTime } from "@/lib/utils";
import { EmptyState, PageTitle, StatusBadge, Badge } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { cardStatusAction, requestCardAction, updateCardLimitsAction } from "@/app/dashboard/actions";

export default async function CardsPage() {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);

  const cards = await prisma.virtualCard.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { transactions: { orderBy: { createdAt: "desc" }, take: 5 }, invoices: true }
  });

  return (
    <>
      <PageTitle title={tr(d, "dashboard.cards")} subtitle={tr(d, "landing.cardsNote")} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-sm font-bold">{tr(d, "dashboard.cardFree")}</h2>
          <p className="mt-1 text-xs muted">{tr(d, "landing.cardFreeLimit")} · {tr(d, "landing.cardFreePrice")}</p>
          <div className="mt-3">
            <FormShell action={requestCardAction} submitLabel={tr(d, "dashboard.requestCard")} submitClassName="btn-secondary btn-sm w-full">
              <input type="hidden" name="tier" value="FREE" />
            </FormShell>
          </div>
        </div>
        <div className="card p-5">
          <h2 className="text-sm font-bold">{tr(d, "dashboard.cardPremium")}</h2>
          <p className="mt-1 text-xs muted">{tr(d, "landing.cardPremiumLimit")} · {tr(d, "landing.cardPremiumPrice")}</p>
          <div className="mt-3">
            <FormShell action={requestCardAction} submitLabel={tr(d, "dashboard.requestCard")} submitClassName="btn-primary btn-sm w-full">
              <input type="hidden" name="tier" value="PREMIUM" />
            </FormShell>
          </div>
        </div>
      </div>

      {cards.length === 0 ? (
        <div className="mt-6">
          <EmptyState title={tr(d, "dashboard.noCards")} description={tr(d, "landing.cardsDesc")} />
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {cards.map((card) => (
            <div key={card.id} className="card overflow-hidden">
              <div className={`relative h-40 bg-gradient-to-br ${card.tier === "PREMIUM" ? "from-electric to-violet" : "from-slate-800 to-navy"} p-5 text-white`}>
                <div className="flex items-start justify-between">
                  <div className="text-xs font-bold uppercase tracking-[0.2em]">BANCO UNITED</div>
                  <Badge tone={card.status === "ACTIVE" ? "green" : card.status === "BLOCKED" ? "red" : "amber"}>
                    {tr(d, `status.${card.status}`)}
                  </Badge>
                </div>
                <div className="absolute bottom-5 left-5 font-mono text-lg tracking-wider">{card.maskNumber}</div>
                <div className="absolute bottom-5 right-5 text-xs text-white/80">
                  {card.tier === "PREMIUM" ? "PREMIUM" : "FREE"} · {card.holderName}
                </div>
              </div>

              <div className="space-y-4 p-5">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <div className="text-xs muted">{tr(d, "dashboard.cardDaily")}</div>
                    <div className="font-semibold tabular-nums">{formatMoney(card.dailyLimitCents, locale)}</div>
                  </div>
                  <div>
                    <div className="text-xs muted">{tr(d, "dashboard.cardMonthly")}</div>
                    <div className="font-semibold tabular-nums">{formatMoney(card.monthlyLimitCents, locale)}</div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {card.status === "REQUESTED" ? (
                    <FormShell action={cardStatusAction} submitLabel={tr(d, "dashboard.cardActivate")} submitClassName="btn-primary btn-sm">
                      <input type="hidden" name="cardId" value={card.id} />
                      <input type="hidden" name="action" value="activate" />
                    </FormShell>
                  ) : null}
                  {card.status === "ACTIVE" ? (
                    <FormShell action={cardStatusAction} submitLabel={tr(d, "dashboard.cardBlock")} submitClassName="btn-danger btn-sm" confirm={{ title: tr(d, "confirm.blockCard.title"), body: tr(d, "confirm.blockCard.body"), danger: true }}>
                      <input type="hidden" name="cardId" value={card.id} />
                      <input type="hidden" name="action" value="block" />
                    </FormShell>
                  ) : null}
                  {card.status === "BLOCKED" ? (
                    <FormShell action={cardStatusAction} submitLabel={tr(d, "dashboard.cardUnblock")} submitClassName="btn-secondary btn-sm">
                      <input type="hidden" name="cardId" value={card.id} />
                      <input type="hidden" name="action" value="unblock" />
                    </FormShell>
                  ) : null}
                </div>

                <details className="card-soft p-4">
                  <summary className="cursor-pointer text-sm font-semibold">{tr(d, "dashboard.cardLimits")}</summary>
                  <div className="mt-3">
                    <FormShell action={updateCardLimitsAction} submitLabel={tr(d, "common.save")} submitClassName="btn-secondary btn-sm w-full">
                      <input type="hidden" name="cardId" value={card.id} />
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="label">{tr(d, "dashboard.cardDaily")} (€)</label>
                          <input name="dailyLimit" type="number" defaultValue={card.dailyLimitCents / 100} className="input" min={1} />
                        </div>
                        <div>
                          <label className="label">{tr(d, "dashboard.cardMonthly")} (€)</label>
                          <input name="monthlyLimit" type="number" defaultValue={card.monthlyLimitCents / 100} className="input" min={1} />
                        </div>
                      </div>
                      <label className="flex items-center gap-2 text-xs muted">
                        <input type="checkbox" name="online" defaultChecked={card.onlineEnabled} className="h-4 w-4 accent-[#3563F5]" /> Online
                      </label>
                      <label className="flex items-center gap-2 text-xs muted">
                        <input type="checkbox" name="contactless" defaultChecked={card.contactlessEnabled} className="h-4 w-4 accent-[#3563F5]" /> Sans contact
                      </label>
                      <label className="flex items-center gap-2 text-xs muted">
                        <input type="checkbox" name="international" defaultChecked={card.internationalEnabled} className="h-4 w-4 accent-[#3563F5]" /> International
                      </label>
                    </FormShell>
                  </div>
                </details>

                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide muted">{tr(d, "dashboard.cardTransactions")}</div>
                  {card.transactions.length === 0 ? (
                    <p className="text-xs muted">{tr(d, "dashboard.cardNoTransactions")}</p>
                  ) : (
                    <ul className="space-y-1.5 text-sm">
                      {card.transactions.map((tx) => (
                        <li key={tx.id} className="flex items-center justify-between gap-2">
                          <span>
                            {tx.merchant}
                            <span className="ml-2 text-xs muted">{fmtDateTime(tx.createdAt, locale)}</span>
                          </span>
                          <span className="tabular-nums">{formatMoney(tx.amountCents, locale)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <p className="text-[11px] muted">{tr(d, "dashboard.cardMaskNote")}</p>
                {card.invoices.length > 0 ? (
                  <div className="text-[11px] muted">
                    {tr(d, "admin.invoices")} : {card.invoices.map((i) => `${i.number} (${formatMoney(i.amountCents, locale)}, ${tr(d, `status.${i.status}`)})`).join(" · ")}
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="mt-6 text-xs muted">{tr(d, "landing.cardsNote")}</p>
    </>
  );
}
