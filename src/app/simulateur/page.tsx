import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import Simulator from "@/components/Simulator";
import PageHero from "@/components/PageHero";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { getLoanSettings } from "@/lib/loans";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { fmtDate } from "@/lib/utils";

export default async function SimulatorPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);
  const settings = await getLoanSettings();
  const feeDef = await prisma.feeDefinition.findUnique({ where: { key: "APPLICATION_FEE" } });
  const user = await getCurrentUser();

  const history = user
    ? await prisma.simulation.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 10 })
    : [];

  return (
    <>
      <SiteHeader />
      <main id="main">
        <PageHero eyebrow={tr(d, "simulator.title")} title={tr(d, "landing.simulatorTitle")} subtitle={tr(d, "landing.simulatorDesc")} size="md" />
        <div className="container-page pb-16">
        <div>
          <Simulator defaultRateBps={settings.annualRateBps} applicationFeeCents={feeDef?.amountCents ?? 26500} isLoggedIn={!!user} />
        </div>

        {user && history.length > 0 ? (
          <div className="card mt-10 overflow-hidden">
            <div className="border-b border-default px-5 py-4 text-sm font-bold">{tr(d, "simulator.history")}</div>
            <div className="table-wrap border-0">
              <table className="table">
                <thead>
                  <tr>
                    <th>{tr(d, "common.date")}</th>
                    <th>{tr(d, "simulator.amount")}</th>
                    <th>{tr(d, "simulator.duration")}</th>
                    <th className="text-right">{tr(d, "simulator.monthly")}</th>
                    <th className="text-right">{tr(d, "simulator.totalRepayable")}</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((s) => (
                    <tr key={s.id} className="tabular-nums">
                      <td>{fmtDate(s.createdAt, locale)}</td>
                      <td>{formatMoney(s.amountCents, locale)}</td>
                      <td>{s.months}</td>
                      <td className="text-right">{formatMoney(s.monthlyPaymentCents, locale)}</td>
                      <td className="text-right">{formatMoney(s.totalRepayableCents, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
