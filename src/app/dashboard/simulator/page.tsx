import Simulator from "@/components/Simulator";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { getLoanSettings } from "@/lib/loans";
import { formatMoney } from "@/lib/money";
import { fmtDate } from "@/lib/utils";
import { PageTitle } from "@/components/ui";

export default async function SimulatorPage() {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);
  const settings = await getLoanSettings();
  const feeDef = await prisma.feeDefinition.findUnique({ where: { key: "APPLICATION_FEE" } });
  const history = await prisma.simulation.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20 });

  return (
    <>
      <PageTitle title={tr(d, "simulator.title")} subtitle={tr(d, "landing.simulatorDesc")} />
      <Simulator defaultRateBps={settings.annualRateBps} applicationFeeCents={feeDef?.amountCents ?? 26500} isLoggedIn />

      <div className="card mt-8 overflow-hidden">
        <div className="border-b border-default px-5 py-4 text-sm font-bold">{tr(d, "simulator.history")}</div>
        {history.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm muted">{tr(d, "common.empty")}</div>
        ) : (
          <div className="table-wrap border-0">
            <table className="table">
              <thead>
                <tr>
                  <th>{tr(d, "common.date")}</th>
                  <th>{tr(d, "simulator.amount")}</th>
                  <th>{tr(d, "simulator.duration")}</th>
                  <th className="text-right">{tr(d, "simulator.monthly")}</th>
                  <th className="text-right">{tr(d, "simulator.totalInterest")}</th>
                  <th className="text-right">{tr(d, "simulator.totalRepayable")}</th>
                </tr>
              </thead>
              <tbody>
                {history.map((s) => (
                  <tr key={s.id} className="tabular-nums">
                    <td className="whitespace-nowrap">{fmtDate(s.createdAt, locale)}</td>
                    <td>{formatMoney(s.amountCents, locale)}</td>
                    <td>{s.months}</td>
                    <td className="text-right">{formatMoney(s.monthlyPaymentCents, locale)}</td>
                    <td className="text-right">{formatMoney(s.totalInterestCents, locale)}</td>
                    <td className="text-right">{formatMoney(s.totalRepayableCents, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
