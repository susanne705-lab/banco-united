import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CalendarClock,
  CircleDollarSign,
  CreditCard,
  FileText,
  Landmark,
  Receipt,
  ShieldCheck
} from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fmtDate } from "@/lib/utils";
import { EmptyState, PageTitle, StatTile, StatusBadge, Badge } from "@/components/ui";
import { BarChart, Donut } from "@/components/Charts";

export default async function DashboardHome() {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);

  const [accounts, loans, nextPayments, ledger, documentsCount, cards] = await Promise.all([
    prisma.account.findMany({ where: { userId: user.id } }),
    prisma.loanApplication.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    prisma.loanPayment.findMany({
      where: { schedule: { loan: { userId: user.id } }, status: { in: ["PENDING", "FAILED"] } },
      orderBy: { dueDate: "asc" },
      take: 3,
      include: { schedule: { include: { loan: true } } }
    }),
    prisma.ledgerEntry.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.document.count({ where: { userId: user.id } }),
    prisma.virtualCard.findMany({ where: { userId: user.id } })
  ]);

  const availableCents = accounts.reduce((sum, a) => sum + a.balanceCents, 0);

  const inRepayment = loans.filter((l) => ["IN_REPAYMENT", "OVERDUE", "DISBURSED"].includes(l.status));
  const totalBorrowed = inRepayment.reduce((s, l) => s + l.amountCents, 0);

  // Capital restant dû = solde de la dernière échéance non réglée
  const openPayments = await prisma.loanPayment.findMany({
    where: { schedule: { loan: { userId: user.id } }, status: { not: "SUCCEEDED" } },
    orderBy: [{ scheduleId: "asc" }, { number: "asc" }]
  });
  const firstOpenBySchedule = new Map<string, (typeof openPayments)[number]>();
  for (const p of openPayments) {
    if (!firstOpenBySchedule.has(p.scheduleId)) firstOpenBySchedule.set(p.scheduleId, p);
  }
  let remainingPrincipalCents = 0;
  for (const p of firstOpenBySchedule.values()) remainingPrincipalCents += p.principalCents + p.balanceCents;

  const nextPayment = nextPayments[0];
  const latestLoan = loans[0];

  const chartData = (() => {
    const months: { label: string; value: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i + 1, 1));
      const total = ledger
        .filter((e) => e.createdAt >= dt && e.createdAt < next)
        .reduce((s, e) => s + (e.type === "DEBIT" ? e.amountCents : 0), 0);
      months.push({ label: dt.toLocaleDateString(locale, { month: "short" }), value: total });
    }
    return months;
  })();

  const kycSteps = [
    { done: !!user.emailVerifiedAt, label: tr(d, "dashboard.kycEmail") },
    { done: !!user.phoneVerifiedAt, label: tr(d, "dashboard.kycPhone") },
    { done: user.kycLevel >= 2, label: tr(d, "dashboard.kycIdentity") },
    { done: user.kycLevel >= 3, label: tr(d, "dashboard.kycAddress") },
    { done: user.kycLevel >= 4, label: tr(d, "dashboard.kycIncome") }
  ];
  const kycDone = kycSteps.filter((s) => s.done).length;

  return (
    <>
      <PageTitle
        title={`${tr(d, "dashboard.welcome")}, ${user.firstName}`}
        subtitle={tr(d, "common.testDisclaimer")}
        actions={
          <Link href="/dashboard/loans/new" className="btn-primary">
            {tr(d, "dashboard.newLoan")} <ArrowRight size={15} />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label={tr(d, "dashboard.availableBalance")}
          value={formatMoney(availableCents, locale)}
          icon={<CircleDollarSign size={18} />}
          tone="blue"
          hint={accounts.length ? `${accounts.length} ${tr(d, "dashboard.accounts").toLowerCase()}` : tr(d, "common.none")}
        />
        <StatTile
          label={tr(d, "dashboard.totalBorrowed")}
          value={formatMoney(totalBorrowed, locale)}
          icon={<Banknote size={18} />}
          tone="violet"
        />
        <StatTile
          label={tr(d, "dashboard.remainingPrincipal")}
          value={formatMoney(remainingPrincipalCents, locale)}
          icon={<Landmark size={18} />}
          tone="amber"
        />
        <StatTile
          label={tr(d, "dashboard.nextPayment")}
          value={nextPayment ? formatMoney(nextPayment.paymentCents, locale) : "—"}
          hint={nextPayment ? fmtDate(nextPayment.dueDate, locale) : tr(d, "dashboard.noPayments")}
          icon={<CalendarClock size={18} />}
          tone="green"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Financement en cours */}
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">{tr(d, "dashboard.financingStatus")}</h2>
            <Link href="/dashboard/loans" className="text-xs link">{tr(d, "dashboard.myLoans")} →</Link>
          </div>
          {latestLoan ? (
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs muted">{tr(d, "dashboard.loanReference")}</div>
                  <div className="font-semibold">{latestLoan.reference}</div>
                </div>
                <div>
                  <div className="text-xs muted">{tr(d, "dashboard.loanAmount")}</div>
                  <div className="font-semibold tabular-nums">{formatMoney(latestLoan.amountCents, locale)}</div>
                </div>
                <div>
                  <div className="text-xs muted">{tr(d, "dashboard.loanDuration")}</div>
                  <div className="font-semibold">{latestLoan.months}</div>
                </div>
                <StatusBadge status={latestLoan.status} dict={d} />
              </div>
              {latestLoan.status === "APPROVED" || latestLoan.status === "PENDING_SIGNATURE" ? (
                <div className="rounded-xl border border-amber-300/50 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  {tr(d, "dashboard.signContract")} —{" "}
                  <Link href={`/dashboard/loans/${latestLoan.id}`} className="font-semibold underline">{latestLoan.reference}</Link>
                </div>
              ) : null}
              {latestLoan.status === "READY_FOR_DISBURSEMENT" ? (
                <div className="rounded-xl border border-violet-300/50 bg-violet-50 px-4 py-3 text-sm text-violet-800">
                  {tr(d, "dashboard.chooseDisbursement")} —{" "}
                  <Link href={`/dashboard/loans/${latestLoan.id}`} className="font-semibold underline">{latestLoan.reference}</Link>
                </div>
              ) : null}
              <div>
                <div className="mb-2 text-xs muted">{tr(d, "dashboard.accountActivity")}</div>
                <BarChart data={chartData} height={140} />
              </div>
            </div>
          ) : (
            <EmptyState
              title={tr(d, "dashboard.noLoans")}
              action={<Link href="/dashboard/loans/new" className="btn-primary btn-sm">{tr(d, "dashboard.newLoan")}</Link>}
            />
          )}
        </div>

        {/* KYC */}
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">{tr(d, "dashboard.kycTitle")}</h2>
            <Badge tone={kycDone === 5 ? "green" : "amber"}>
              {kycDone}/5
            </Badge>
          </div>
          <div className="mt-5 flex justify-center">
            <Donut value={kycDone} max={5} label={`${Math.round((kycDone / 5) * 100)} %`} sublabel={tr(d, "dashboard.kycLevel")} />
          </div>
          <ul className="mt-5 space-y-2 text-sm">
            {kycSteps.map((s) => (
              <li key={s.label} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <ShieldCheck size={14} className={s.done ? "text-emerald-600" : "text-muted"} />
                  {s.label}
                </span>
                <span className={s.done ? "text-emerald-600" : "muted"}>{s.done ? "✓" : "—"}</span>
              </li>
            ))}
          </ul>
          <Link href="/dashboard/documents" className="btn-secondary btn-sm mt-4 w-full">{tr(d, "dashboard.kycSubmit")}</Link>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Dernières transactions */}
        <div className="card overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-default px-5 py-4">
            <h2 className="text-sm font-bold">{tr(d, "dashboard.recentTransactions")}</h2>
            <Link href="/dashboard/transactions" className="text-xs link">{tr(d, "common.all")} →</Link>
          </div>
          {ledger.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm muted">{tr(d, "common.empty")}</div>
          ) : (
            <div className="table-wrap border-0">
              <table className="table">
                <thead>
                  <tr>
                    <th>{tr(d, "common.date")}</th>
                    <th>Libellé</th>
                    <th className="text-right">{tr(d, "common.amount")}</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((e) => (
                    <tr key={e.id}>
                      <td className="whitespace-nowrap muted">{fmtDate(e.createdAt, locale)}</td>
                      <td>{e.label}</td>
                      <td className={`text-right font-semibold tabular-nums ${e.type === "DEBIT" ? "text-rose-600" : "text-emerald-600"}`}>
                        {e.type === "DEBIT" ? "−" : "+"} {formatMoney(e.amountCents, locale)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Raccourcis */}
        <div className="space-y-3">
          {[
            { href: "/dashboard/cards", icon: <CreditCard size={17} />, label: tr(d, "dashboard.cards"), hint: `${cards.length}` },
            { href: "/dashboard/repayments", icon: <Receipt size={17} />, label: tr(d, "dashboard.repayments"), hint: nextPayment ? fmtDate(nextPayment.dueDate, locale) : "—" },
            { href: "/dashboard/documents", icon: <FileText size={17} />, label: tr(d, "dashboard.documents"), hint: `${documentsCount}` },
            { href: "/dashboard/messages", icon: <ArrowRight size={17} />, label: tr(d, "dashboard.messages"), hint: "" }
          ].map((x) => (
            <Link key={x.href} href={x.href} className="card flex items-center justify-between gap-3 p-4 transition-colors hover:border-electric/40">
              <span className="flex items-center gap-3 text-sm font-semibold">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-electric-50 text-electric dark:bg-electric/15">{x.icon}</span>
                {x.label}
              </span>
              <span className="text-xs muted">{x.hint}</span>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
