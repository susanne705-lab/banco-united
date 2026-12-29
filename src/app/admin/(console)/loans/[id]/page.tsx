import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fmtDate, fmtDateTime } from "@/lib/utils";
import { Alert, PageTitle, StatusBadge } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { disbursementAction, loanDecisionAction, loanFeeAction } from "@/app/admin/actions";
import type { ScheduleRow } from "@/lib/finance";

export default async function AdminLoanDetail({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  const { id } = await params;
  if (!can(admin, "loans.view")) return <Alert kind="error">{tr(d, "admin.noAccess")}</Alert>;

  const loan = await prisma.loanApplication.findUnique({
    where: { id },
    include: {
      user: { include: { addresses: true } },
      contract: true,
      schedule: { include: { payments: { orderBy: { number: "asc" } } } },
      disbursements: { orderBy: { createdAt: "desc" } },
      documents: { orderBy: { createdAt: "desc" } },
      fees: true
    }
  });
  if (!loan) notFound();

  const rows = (loan.schedule?.rows ?? []) as unknown as ScheduleRow[];
  const canReview = can(admin, "loans.review");
  const canDecide = can(admin, "loans.decide");
  const canAuthorize = can(admin, "disbursements.authorize");
  const canExecute = can(admin, "disbursements.execute");
  const canManageFees = can(admin, "fees.manage");
  const feesDue = loan.fees.filter((f) => f.status === "DUE");

  const decidable = ["SUBMITTED", "UNDER_REVIEW", "DOCUMENTS_REQUESTED"].includes(loan.status);

  return (
    <>
      <PageTitle
        title={`${loan.reference}`}
        subtitle={`${loan.user.firstName} ${loan.user.lastName} · ${loan.user.email}`}
        actions={<Link href="/admin/loans" className="btn-secondary btn-sm">{tr(d, "common.back")}</Link>}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">{tr(d, "dashboard.loanDetails")}</h2>
              <StatusBadge status={loan.status} dict={d} />
            </div>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
              {[
                [tr(d, "dashboard.loanAmount"), formatMoney(loan.amountCents, locale)],
                [tr(d, "dashboard.loanDuration"), `${loan.months} ${tr(d, "common.month")}`],
                [tr(d, "simulator.rate"), `${(loan.annualRateBps / 100).toFixed(2)} %`],
                [tr(d, "simulator.monthly"), loan.monthlyPaymentCents ? formatMoney(loan.monthlyPaymentCents, locale) : "—"],
                [tr(d, "simulator.totalInterest"), loan.totalInterestCents ? formatMoney(loan.totalInterestCents, locale) : "—"],
                [tr(d, "simulator.totalRepayable"), loan.totalRepayableCents ? formatMoney(loan.totalRepayableCents, locale) : "—"],
                [
                  tr(d, "dashboard.loanFees"),
                  loan.fees.find((f) => f.definitionKey === "APPLICATION_FEE")
                    ? `${formatMoney(loan.fees.find((f) => f.definitionKey === "APPLICATION_FEE")!.amountCents, locale)} · ${tr(d, `status.${loan.fees.find((f) => f.definitionKey === "APPLICATION_FEE")!.status}`)}`
                    : "—"
                ],
                [tr(d, "dashboard.loanPurpose"), loan.purpose || "—"],
                [tr(d, "common.date"), fmtDate(loan.createdAt, locale)],
                [tr(d, "admin.decisionNote"), loan.decisionNote || "—"]
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs muted">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {rows.length > 0 ? (
            <div className="card overflow-hidden">
              <div className="border-b border-default px-5 py-4 text-sm font-bold">{tr(d, "simulator.schedule")}</div>
              <div className="table-wrap border-0 max-h-[420px] overflow-y-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>{tr(d, "simulator.number")}</th>
                      <th>{tr(d, "simulator.dueDate")}</th>
                      <th className="text-right">{tr(d, "simulator.payment")}</th>
                      <th className="text-right">{tr(d, "simulator.interest")}</th>
                      <th className="text-right">{tr(d, "simulator.principal")}</th>
                      <th className="text-right">{tr(d, "simulator.balance")}</th>
                      <th>{tr(d, "common.status")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.number} className="tabular-nums">
                        <td className="muted">{r.number}</td>
                        <td className="whitespace-nowrap">{r.dueDate.split("-").reverse().join("/")}</td>
                        <td className="text-right">{formatMoney(r.paymentCents, locale)}</td>
                        <td className="text-right">{formatMoney(r.interestCents, locale)}</td>
                        <td className="text-right">{formatMoney(r.principalCents, locale)}</td>
                        <td className="text-right">{formatMoney(r.balanceCents, locale)}</td>
                        <td>
                          {loan.schedule?.payments.find((p) => p.number === r.number) ? (
                            <StatusBadge status={loan.schedule.payments.find((p) => p.number === r.number)!.status} dict={d} />
                          ) : (
                            <span className="text-xs muted">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          <div className="card overflow-hidden">
            <div className="border-b border-default px-5 py-4 text-sm font-bold">{tr(d, "admin.documents")}</div>
            <ul className="divide-y" style={{ borderColor: "var(--border)" }}>
              {loan.documents.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-2 px-5 py-3 text-sm">
                  <span>
                    {doc.title}
                    <span className="block text-xs muted">{doc.type} · {fmtDateTime(doc.createdAt, locale)} · {doc.language.toUpperCase()}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <StatusBadge status={doc.status} dict={d} />
                    <a href={`/api/documents/${doc.id}`} target="_blank" rel="noreferrer" className="link text-xs">{tr(d, "common.view")}</a>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="space-y-4">
          {decidable && (canReview || canDecide) ? (
            <div className="card p-5">
              <h2 className="text-sm font-bold">{tr(d, "admin.loanDecision")}</h2>
              <div className="mt-3 space-y-3">
                {canReview ? (
                  <>
                    <FormShell action={loanDecisionAction} submitLabel={tr(d, "admin.startReview")} submitClassName="btn-secondary btn-sm w-full">
                      <input type="hidden" name="loanId" value={loan.id} />
                      <input type="hidden" name="action" value="start_review" />
                    </FormShell>
                    <FormShell action={loanDecisionAction} submitLabel={tr(d, "admin.requestDocs")} submitClassName="btn-secondary btn-sm w-full">
                      <input type="hidden" name="loanId" value={loan.id} />
                      <input type="hidden" name="action" value="request_docs" />
                      <input name="note" placeholder={tr(d, "admin.reviewNote")} className="input" />
                    </FormShell>
                  </>
                ) : null}
                {canDecide ? (
                  <>
                    <FormShell action={loanDecisionAction} submitLabel={tr(d, "admin.approve")} submitClassName="btn-primary btn-sm w-full" confirm={{ title: tr(d, "confirm.approveLoan.title"), body: tr(d, "confirm.approveLoan.body"), danger: false }}>
                      <input type="hidden" name="loanId" value={loan.id} />
                      <input type="hidden" name="action" value="approve" />
                      <textarea name="note" rows={2} placeholder={tr(d, "admin.decisionNote")} className="textarea" />
                    </FormShell>
                    <FormShell action={loanDecisionAction} submitLabel={tr(d, "admin.reject")} submitClassName="btn-danger btn-sm w-full" confirm={{ title: tr(d, "confirm.rejectLoan.title"), body: tr(d, "confirm.rejectLoan.body"), danger: true }}>
                      <input type="hidden" name="loanId" value={loan.id} />
                      <input type="hidden" name="action" value="reject" />
                      <textarea name="note" rows={2} required placeholder={tr(d, "admin.reviewNote")} className="textarea" />
                    </FormShell>
                  </>
                ) : null}
              </div>
              <p className="mt-3 text-[11px] muted">{tr(d, "admin.aiDisclaimer")}</p>
            </div>
          ) : null}

          {canManageFees ? (
            <div className="card p-5">
              <h2 className="text-sm font-bold">{tr(d, "admin.loanFeesTitle")}</h2>
              {loan.fees.length === 0 ? (
                <p className="mt-2 text-xs muted">{tr(d, "admin.feesNone")}</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {loan.fees.map((f) => (
                    <li key={f.id} className="card-soft p-3 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{f.label}</span>
                        <StatusBadge status={f.status} dict={d} />
                      </div>
                      <div className="mt-1 text-xs muted">
                        {formatMoney(f.amountCents, locale)} · {f.reference}
                        {f.paidAt ? ` · ${tr(d, "dashboard.feePaidOn")} ${fmtDate(f.paidAt, locale)}` : ""}
                      </div>
                      {f.status === "DUE" ? (
                        <div className="mt-2">
                          <FormShell action={loanFeeAction} submitLabel={tr(d, "admin.feeWaive")} submitClassName="btn-ghost btn-sm" confirm={{ title: tr(d, "confirm.waiveFee.title"), body: tr(d, "confirm.waiveFee.body"), danger: true }}>
                            <input type="hidden" name="loanId" value={loan.id} />
                            <input type="hidden" name="feeId" value={f.id} />
                            <input type="hidden" name="action" value="waive" />
                          </FormShell>
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-4 border-t border-default pt-4">
                <h3 className="text-xs font-bold">{tr(d, "admin.feeAddTitle")}</h3>
                <p className="mt-1 text-[11px] muted">{tr(d, "admin.feeAddBody")}</p>
                <div className="mt-2">
                  <FormShell action={loanFeeAction} submitLabel={tr(d, "admin.feeAdd")} submitClassName="btn-primary btn-sm w-full" confirm={{ title: tr(d, "confirm.addFee.title"), body: tr(d, "confirm.addFee.body"), danger: false }}>
                    <input type="hidden" name="loanId" value={loan.id} />
                    <input type="hidden" name="action" value="add" />
                    <div>
                      <label className="label" htmlFor="feeLabel">{tr(d, "admin.feeLabel")}</label>
                      <input id="feeLabel" name="label" required maxLength={120} placeholder={tr(d, "admin.feeLabelPlaceholder")} className="input" />
                    </div>
                    <div>
                      <label className="label" htmlFor="feeAmount">{tr(d, "admin.feeAmount")}</label>
                      <input id="feeAmount" name="amount" type="number" min={1} step={1} required className="input" />
                    </div>
                    <div>
                      <label className="label" htmlFor="feeExplanation">{tr(d, "admin.feeExplanation")}</label>
                      <textarea id="feeExplanation" name="explanation" rows={2} maxLength={500} className="textarea" />
                    </div>
                  </FormShell>
                </div>
                {feesDue.length > 0 ? (
                  <p className="mt-3 text-[11px] text-amber-600">{tr(d, "admin.feesBlocking")}</p>
                ) : null}
              </div>
            </div>
          ) : null}

          {loan.disbursements.length > 0 ? (
            <div className="card p-5">
              <h2 className="text-sm font-bold">{tr(d, "admin.disbursements")}</h2>
              <ul className="mt-3 space-y-3">
                {loan.disbursements.map((ds) => (
                  <li key={ds.id} className="card-soft p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{ds.reference}</span>
                      <StatusBadge status={ds.status} dict={d} />
                    </div>
                    <div className="mt-1 text-xs muted">{formatMoney(ds.amountCents, locale)} · {ds.destination}</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {ds.status === "PENDING" && canAuthorize ? (
                        <FormShell action={disbursementAction} submitLabel={tr(d, "admin.authorizeDisbursement")} submitClassName="btn-primary btn-sm" confirm={{ title: tr(d, "confirm.authorizeDisbursement.title"), body: tr(d, "confirm.authorizeDisbursement.body"), danger: false }}>
                          <input type="hidden" name="disbursementId" value={ds.id} />
                          <input type="hidden" name="action" value="authorize" />
                        </FormShell>
                      ) : null}
                      {ds.status === "AUTHORIZED" && canExecute ? (
                        <>
                          <FormShell action={disbursementAction} submitLabel={tr(d, "admin.executeDisbursement")} submitClassName="btn-primary btn-sm" confirm={{ title: tr(d, "confirm.executeDisbursement.title"), body: tr(d, "confirm.executeDisbursement.body"), danger: false }}>
                            <input type="hidden" name="disbursementId" value={ds.id} />
                            <input type="hidden" name="action" value="execute" />
                          </FormShell>
                          <FormShell action={disbursementAction} submitLabel={tr(d, "admin.markFailed")} submitClassName="btn-danger btn-sm" confirm={{ title: tr(d, "confirm.failDisbursement.title"), body: tr(d, "confirm.failDisbursement.body"), danger: true }}>
                            <input type="hidden" name="disbursementId" value={ds.id} />
                            <input type="hidden" name="action" value="mark_failed" />
                          </FormShell>
                        </>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="card p-5 text-xs muted">
            <div className="font-bold text-[color:var(--text)]">{tr(d, "admin.client")}</div>
            <div className="mt-2">{loan.user.firstName} {loan.user.lastName}</div>
            <div>{loan.user.email}</div>
            <div>{loan.user.phone ?? "—"}</div>
            <div>KYC {loan.user.kycLevel}/4</div>
            <Link href={`/admin/clients/${loan.userId}`} className="link mt-2 inline-block">{tr(d, "common.view")} →</Link>
          </div>
        </aside>
      </div>
    </>
  );
}
