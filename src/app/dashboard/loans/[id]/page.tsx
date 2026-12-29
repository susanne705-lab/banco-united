import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Download, FileText } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fmtDate, fmtDateTime } from "@/lib/utils";
import { Alert, Badge, PageTitle, StatusBadge } from "@/components/ui";
import FormShell from "@/components/FormShell";
import InsuranceConfirmModal from "@/components/InsuranceConfirmModal";
import { payLoanFeeAction, requestDisbursementAction, sendMessageAction, signContractAction, submitLoanAction, uploadSignedContractAction } from "@/app/dashboard/actions";
import type { ScheduleRow } from "@/lib/finance";

export default async function LoanDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);
  const { id } = await params;

  const loan = await prisma.loanApplication.findFirst({
    where: { id, userId: user.id },
    include: {
      contract: true,
      schedule: true,
      insurance: true,
      disbursements: { orderBy: { createdAt: "desc" } },
      documents: { orderBy: { createdAt: "desc" } },
      fees: true
    }
  });
  if (!loan) notFound();

  const methods = await prisma.paymentMethod.findMany({ where: { userId: user.id, status: "VERIFIED" } });
  const conversation = await prisma.conversation.findFirst({
    where: { loanId: loan.id },
    orderBy: { createdAt: "asc" },
    include: { messages: { orderBy: { createdAt: "asc" }, take: 50 } }
  });
  const dueFees = loan.fees.filter((f) => f.status === "DUE");
  const paidFees = loan.fees.filter((f) => f.status === "PAID");
  const account = await prisma.account.findFirst({ where: { userId: user.id, kind: "RECEIVING" }, orderBy: { createdAt: "asc" } });
  const balanceCents = account?.balanceCents ?? 0;
  const rows = (loan.schedule?.rows ?? []) as unknown as ScheduleRow[];
  const quote = loan.monthlyPaymentCents
    ? {
        monthly: loan.monthlyPaymentCents,
        interest: loan.totalInterestCents ?? 0,
        repayable: loan.totalRepayableCents ?? 0
      }
    : null;

  const canSubmit = loan.status === "DRAFT" || loan.status === "DOCUMENTS_REQUESTED";
  const canSign = (loan.status === "APPROVED" || loan.status === "PENDING_SIGNATURE") && !!loan.contract;
  const canDisburse = loan.status === "READY_FOR_DISBURSEMENT";

  return (
    <>
      <PageTitle
        title={`${tr(d, "dashboard.loanDetails")} ${loan.reference}`}
        subtitle={`${formatMoney(loan.amountCents, locale)} · ${loan.months} ${tr(d, "common.month")} · ${(loan.annualRateBps / 100).toFixed(2)} %`}
        actions={<StatusBadge status={loan.status} dict={d} />}
      />

      {loan.insurance && loan.insurance.status === "PENDING" ? (
        <InsuranceConfirmModal loanId={loan.id} reference={loan.insurance.reference} />
      ) : null}

      {loan.decisionNote ? (
        <div className="mb-5">
          <Alert kind={loan.status === "REJECTED" ? "error" : "info"}>
            <strong>{tr(d, "admin.decisionNote")} :</strong> {loan.decisionNote}
          </Alert>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="text-sm font-bold">{tr(d, "dashboard.loanDetails")}</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              {[
                [tr(d, "dashboard.loanReference"), loan.reference],
                [tr(d, "dashboard.loanAmount"), formatMoney(loan.amountCents, locale)],
                [tr(d, "dashboard.loanDuration"), `${loan.months} ${tr(d, "common.month")}`],
                [tr(d, "simulator.rate"), `${(loan.annualRateBps / 100).toFixed(2)} %`],
                [tr(d, "simulator.monthly"), quote ? formatMoney(quote.monthly, locale) : "—"],
                [tr(d, "simulator.totalInterest"), quote ? formatMoney(quote.interest, locale) : "—"],
                [tr(d, "simulator.totalRepayable"), quote ? formatMoney(quote.repayable, locale) : "—"],
                [tr(d, "dashboard.loanFees"), loan.applicationFeeCents > 0 ? formatMoney(loan.applicationFeeCents, locale) : "—"],
                [tr(d, "common.date"), fmtDate(loan.createdAt, locale)],
                [tr(d, "dashboard.loanPurpose"), loan.purpose || "—"],
                [tr(d, "dashboard.nextDueDate"), loan.firstPaymentDate ? fmtDate(loan.firstPaymentDate, locale) : "—"]
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs muted">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {loan.insurance ? (
            <div className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold">{tr(d, "dashboard.insuranceTitle")}</h2>
                  <p className="mt-1 text-xs muted">
                    {loan.insurance.status === "SUBMITTED"
                      ? tr(d, "dashboard.insuranceDone")
                      : loan.insurance.status === "CONFIRMED"
                        ? tr(d, "dashboard.insurancePending")
                        : tr(d, "dashboard.insuranceAwaitingConfirm")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={loan.insurance.status} dict={d} />
                  <Link href={`/dashboard/loans/${loan.id}/assurance`} className="btn-primary btn-sm">
                    {loan.insurance.status === "SUBMITTED"
                      ? tr(d, "dashboard.insuranceView")
                      : loan.insurance.status === "CONFIRMED"
                        ? tr(d, "dashboard.insuranceSubmit")
                        : tr(d, "dashboard.insuranceConfirm")}
                  </Link>
                </div>
              </div>
            </div>
          ) : null}

          {conversation ? (
            <div className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold">{tr(d, "dashboard.loanChat")}</h2>
                  <p className="mt-1 text-xs muted">
                    {conversation.reference} · {conversation.messages.length} {tr(d, "dashboard.messages")}
                  </p>
                </div>
                <Link href={`/dashboard/messages/${conversation.id}`} className="btn-secondary btn-sm">
                  {tr(d, "dashboard.loanChatOpen")}
                </Link>
              </div>
              <ul className="mt-4 space-y-2">
                {conversation.messages.slice(-3).map((m) => (
                  <li
                    key={m.id}
                    className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                      m.senderType === "USER" ? "bg-electric text-white" : "card-soft"
                    }`}
                  >
                    <span className="block whitespace-pre-wrap">{m.body}</span>
                    <span className={`mt-1 block text-[10px] ${m.senderType === "USER" ? "text-white/70" : "muted"}`}>
                      {m.senderType === "USER" ? tr(d, "dashboard.profile") : "BANCO UNITED"} · {fmtDateTime(m.createdAt, locale)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3">
                <FormShell action={sendMessageAction} submitLabel={tr(d, "dashboard.send")}>
                  <input type="hidden" name="conversationId" value={conversation.id} />
                  <textarea name="body" rows={2} required placeholder={tr(d, "dashboard.messagePlaceholder")} className="textarea" />
                </FormShell>
              </div>
            </div>
          ) : null}

          {rows.length > 0 ? (
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-default px-5 py-4">
                <h2 className="text-sm font-bold">{tr(d, "simulator.schedule")}</h2>
                <span className="text-xs muted">{rows.length} {tr(d, "common.month")}</span>
              </div>
              <div className="table-wrap border-0">
                <table className="table">
                  <thead>
                    <tr>
                      <th>{tr(d, "simulator.number")}</th>
                      <th>{tr(d, "simulator.dueDate")}</th>
                      <th className="text-right">{tr(d, "simulator.payment")}</th>
                      <th className="text-right">{tr(d, "simulator.interest")}</th>
                      <th className="text-right">{tr(d, "simulator.principal")}</th>
                      <th className="text-right">{tr(d, "simulator.balance")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.number} className="tabular-nums">
                        <td className="muted">{r.number}</td>
                        <td className="whitespace-nowrap">{r.dueDate.split("-").reverse().join("/")}</td>
                        <td className="text-right font-medium">{formatMoney(r.paymentCents, locale)}</td>
                        <td className="text-right">{formatMoney(r.interestCents, locale)}</td>
                        <td className="text-right">{formatMoney(r.principalCents, locale)}</td>
                        <td className="text-right">{formatMoney(r.balanceCents, locale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          {loan.documents.length > 0 ? (
            <div className="card overflow-hidden">
              <div className="border-b border-default px-5 py-4 text-sm font-bold">{tr(d, "dashboard.documents")}</div>
              <ul className="divide-y" style={{ borderColor: "var(--border)" }}>
                {loan.documents.map((doc) => (
                  <li key={doc.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <span className="flex items-center gap-2.5 text-sm">
                      <FileText size={15} className="text-electric" />
                      <span>
                        <span className="block font-medium">{doc.title}</span>
                        <span className="block text-xs muted">{fmtDateTime(doc.createdAt, locale)} · {doc.language.toUpperCase()}</span>
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <StatusBadge status={doc.status} dict={d} />
                      <a href={`/api/documents/${doc.id}`} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">
                        <Download size={13} />
                      </a>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        {/* Panneau d'actions */}
        <aside className="space-y-4">
          {canSubmit ? (
            <div className="card p-5">
              <h2 className="text-sm font-bold">{tr(d, "dashboard.loanSubmit")}</h2>
              <p className="mt-1 text-xs muted">{tr(d, "landing.step2Desc")}</p>
              <div className="mt-3">
                <FormShell action={submitLoanAction} submitLabel={tr(d, "dashboard.loanSubmit")} confirm={{ title: tr(d, "confirm.submitLoan.title"), body: tr(d, "confirm.submitLoan.body"), danger: false }}>
                  <input type="hidden" name="loanId" value={loan.id} />
                </FormShell>
              </div>
              <Link href="/dashboard/simulator" className="btn-ghost btn-sm mt-2 w-full">{tr(d, "simulator.title")}</Link>
            </div>
          ) : null}

          {canSign ? (
            <div className="card p-5">
              <h2 className="text-sm font-bold">{tr(d, "dashboard.signContract")}</h2>
              <p className="mt-1 text-xs muted">{loan.contract!.contractNumber}</p>
              <div className="mt-3">
                <FormShell action={signContractAction} submitLabel={tr(d, "dashboard.signContract")} confirm={{ title: tr(d, "confirm.signContract.title"), body: tr(d, "confirm.signContract.body"), danger: false }}>
                  <input type="hidden" name="loanId" value={loan.id} />
                  <div>
                    <label className="label" htmlFor="typedName">{tr(d, "dashboard.signTypedName")}</label>
                    <input id="typedName" name="typedName" required placeholder={`${user.firstName} ${user.lastName}`} className="input" />
                  </div>
                  <label className="flex items-start gap-2 text-xs muted">
                    <input type="checkbox" required className="mt-0.5 h-4 w-4 accent-[#3563F5]" />
                    {tr(d, "dashboard.signConfirm")}
                  </label>
                </FormShell>
              </div>
            </div>
          ) : null}

          {loan.status === "SIGNED_CONTRACT_PENDING" ? (
            <div className="card p-5">
              <h2 className="text-sm font-bold">{tr(d, "dashboard.signedContractTitle")}</h2>
              <p className="mt-1 text-xs muted">{tr(d, "dashboard.signedContractBody")}</p>
              <div className="mt-3">
                <FormShell action={uploadSignedContractAction} submitLabel={tr(d, "dashboard.signedContractSubmit")}>
                  <input type="hidden" name="loanId" value={loan.id} />
                  <input
                    type="file"
                    name="file"
                    required
                    accept="application/pdf,image/png,image/jpeg,image/webp"
                    className="input file:mr-3 file:rounded-lg file:border-0 file:bg-electric/10 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-electric"
                  />
                </FormShell>
              </div>
            </div>
          ) : null}

          {dueFees.length > 0 ? (
            <div className="card p-5">
              <h2 className="text-sm font-bold">{tr(d, "dashboard.feeTitle")}</h2>
              <p className="mt-1 text-xs muted">{tr(d, "dashboard.feeBody")}</p>
              <div className="mt-4 rounded-xl card-soft p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="muted">{tr(d, "dashboard.feeBalance")}</span>
                  <span className="font-bold tabular-nums">{formatMoney(balanceCents, locale)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="muted">{tr(d, "dashboard.feeDepositQuestion")}</span>
                  <Link href="/dashboard/accounts" className="link font-semibold">{tr(d, "dashboard.feeDeposit")}</Link>
                </div>
              </div>
              <ul className="mt-3 space-y-3">
                {dueFees.map((f) => {
                  const enough = balanceCents >= f.amountCents;
                  return (
                    <li key={f.id} className="rounded-xl border border-default p-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold">{f.label}</span>
                        <span className="text-lg font-extrabold tabular-nums">{formatMoney(f.amountCents, locale)}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] muted">
                        {f.reference}
                        {f.dueDate ? ` · ${tr(d, "admin.feeDueDate")} ${fmtDate(f.dueDate, locale)}` : ""}
                      </p>
                      {f.explanation ? <p className="mt-1 text-[11px] muted">{f.explanation}</p> : null}
                      {enough ? (
                        <div className="mt-2">
                          <FormShell
                            action={payLoanFeeAction}
                            submitLabel={`${tr(d, "dashboard.feePay")} · ${formatMoney(f.amountCents, locale)}`}
                            submitClassName="btn-primary btn-sm w-full"
                            confirm={{ title: tr(d, "confirm.payFee.title"), body: tr(d, "confirm.payFee.body"), danger: false }}
                          >
                            <input type="hidden" name="loanId" value={loan.id} />
                            <input type="hidden" name="feeId" value={f.id} />
                          </FormShell>
                        </div>
                      ) : (
                        <div className="mt-2 space-y-2">
                          <p className="text-[11px] text-amber-600">{tr(d, "dashboard.feeInsufficient")}</p>
                          <Link href="/dashboard/accounts" className="btn-secondary btn-sm w-full">
                            {tr(d, "dashboard.feeDeposit")}
                          </Link>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {paidFees.length > 0 ? (
            <div className="card p-5">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={18} className="text-emerald-500" />
                <h2 className="text-sm font-bold">{tr(d, "dashboard.feePaidLabel")}</h2>
              </div>
              <p className="mt-2 text-xs muted">{tr(d, dueFees.length > 0 ? "dashboard.feePaidRemaining" : "dashboard.feePaid")}</p>
              <ul className="mt-3 space-y-2">
                {paidFees.map((f) => (
                  <li key={f.id} className="flex items-baseline justify-between gap-3 text-sm">
                    <span>
                      <span className="block font-semibold">{f.label}</span>
                      <span className="block text-[11px] muted">
                        {f.reference}
                        {f.paidAt ? ` · ${tr(d, "dashboard.feePaidOn")} ${fmtDate(f.paidAt, locale)}` : ""}
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">{formatMoney(f.amountCents, locale)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {canDisburse ? (
            <div className="card p-5">
              <h2 className="text-sm font-bold">{tr(d, "dashboard.chooseDisbursement")}</h2>
              {methods.length === 0 ? (
                <div className="mt-3 space-y-3">
                  <p className="text-xs muted">{tr(d, "errors.methodNotVerified")}</p>
                  <Link href="/dashboard/accounts" className="btn-secondary btn-sm w-full">{tr(d, "dashboard.addMethod")}</Link>
                </div>
              ) : (
                <div className="mt-3">
                  <FormShell action={requestDisbursementAction} submitLabel={tr(d, "dashboard.requestDisbursement")} confirm={{ title: tr(d, "confirm.requestDisbursement.title"), body: tr(d, "confirm.requestDisbursement.body"), danger: false }}>
                    <input type="hidden" name="loanId" value={loan.id} />
                    <div>
                      <label className="label" htmlFor="methodId">{tr(d, "dashboard.chooseDisbursement")}</label>
                      <select id="methodId" name="methodId" required className="select">
                        {methods.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label} · {m.type} · •••• {m.last4}
                          </option>
                        ))}
                      </select>
                    </div>
                  </FormShell>
                </div>
              )}
            </div>
          ) : null}

          {loan.disbursements.length > 0 ? (
            <div className="card p-5">
              <h2 className="text-sm font-bold">{tr(d, "dashboard.disbursementStatus")}</h2>
              <ul className="mt-3 space-y-3">
                {loan.disbursements.map((ds) => (
                  <li key={ds.id} className="card-soft p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{ds.reference}</span>
                      <StatusBadge status={ds.status} dict={d} />
                    </div>
                    <div className="mt-1 text-xs muted">{formatMoney(ds.amountCents, locale)} · {ds.destination}</div>
                    {ds.failureReason ? <div className="mt-1 text-xs text-rose-600">{ds.failureReason}</div> : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="card p-5 text-xs muted leading-relaxed">
            <Badge tone="blue">{tr(d, "common.envTest")}</Badge>
            <p className="mt-2">{tr(d, "common.testDisclaimer")}</p>
          </div>
        </aside>
      </div>
    </>
  );
}
