import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, ShieldCheck, Sparkles } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fmtDateTime } from "@/lib/utils";
import { Alert, Badge, PageTitle, StatusBadge } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { confirmInsuranceFormAction, submitInsuranceFormAction } from "@/app/dashboard/actions";
import type { InsuranceAnswers } from "@/lib/insurance-pdf";

export default async function LoanInsurancePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);
  const { id } = await params;

  const loan = await prisma.loanApplication.findFirst({
    where: { id, userId: user.id },
    include: { insurance: true, schedule: true }
  });
  if (!loan) notFound();

  const [profile, address] = await Promise.all([
    prisma.userProfile.findUnique({ where: { userId: user.id } }),
    prisma.userAddress.findFirst({ where: { userId: user.id, isPrimary: true } })
  ]);

  const saved = (loan.insurance?.answers ?? null) as InsuranceAnswers | null;
  const submitted = loan.insurance?.status === "SUBMITTED";
  const confirmed = submitted || loan.insurance?.status === "CONFIRMED";
  const certificate = loan.insurance?.documentId
    ? await prisma.document.findUnique({ where: { id: loan.insurance.documentId } })
    : null;

  const incomeDefault = saved?.annualIncome ?? (profile?.annualIncomeCents ? String(Math.round(profile.annualIncomeCents / 100)) : "");
  const v = (key: keyof InsuranceAnswers, fallback = "") => saved?.[key] ?? fallback;

  const marital = ["single", "married", "pacs", "divorced", "widowed"];

  return (
    <>
      <PageTitle
        title={tr(d, "insurance.title")}
        subtitle={`${loan.reference} · ${formatMoney(loan.amountCents, locale)} · ${loan.months} ${tr(d, "common.month")}`}
        actions={<StatusBadge status={loan.status} dict={d} />}
      />

      <div className="mb-5">
        <Link href={`/dashboard/loans/${loan.id}`} className="btn-ghost btn-sm">← {tr(d, "insurance.backToLoan")}</Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          {!loan.insurance ? (
            <div className="card p-6">
              <Alert kind="info">{tr(d, "insurance.noForm")}</Alert>
            </div>
          ) : submitted ? (
            <>
              <div className="card p-6">
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-electric to-violet text-white">
                    <ShieldCheck size={18} />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold">{tr(d, "insurance.submittedTitle")}</h2>
                    <p className="mt-1 text-xs muted">{tr(d, "insurance.submittedDesc")}</p>
                    <p className="mt-2 text-xs muted">
                      {tr(d, "insurance.formReference")} : <span className="font-mono">{loan.insurance.reference}</span>
                      {loan.insurance.submittedAt ? ` · ${fmtDateTime(loan.insurance.submittedAt, locale)}` : ""}
                    </p>
                  </div>
                </div>
                {certificate ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-default p-4">
                    <span className="text-sm">
                      <span className="block font-semibold">{certificate.title}</span>
                      <span className="block text-xs muted">{certificate.reference} · {fmtDateTime(certificate.createdAt, locale)}</span>
                    </span>
                    <a href={`/api/documents/${certificate.id}`} target="_blank" rel="noreferrer" className="btn-primary btn-sm">
                      <Download size={14} />
                      {tr(d, "insurance.downloadCertificate")}
                    </a>
                  </div>
                ) : null}
              </div>

              <div className="card p-5">
                <h2 className="text-sm font-bold">{tr(d, "insurance.summaryTitle")}</h2>
                <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                  {[
                    [tr(d, "insurance.birthDate"), v("birthDate") || "—"],
                    [tr(d, "insurance.birthPlace"), v("birthPlace") || "—"],
                    [tr(d, "insurance.nationality"), v("nationality") || "—"],
                    [tr(d, "insurance.maritalStatus"), v("maritalStatus") ? tr(d, `insurance.${v("maritalStatus")}`) : "—"],
                    [tr(d, "insurance.phone"), v("phone", user.phone ?? "") || "—"],
                    [tr(d, "insurance.email"), v("email", user.email) || "—"],
                    [tr(d, "insurance.address"), [v("address"), v("postalCode"), v("city"), v("country")].filter(Boolean).join(", ") || "—"],
                    [tr(d, "insurance.occupation"), v("occupation", profile?.occupation ?? "") || "—"],
                    [tr(d, "insurance.employer"), v("employer", profile?.employer ?? "") || "—"],
                    [tr(d, "insurance.annualIncome"), incomeDefault ? `${incomeDefault} €` : "—"],
                    [tr(d, "insurance.beneficiaryName"), v("beneficiaryName") || "—"],
                    [tr(d, "insurance.beneficiaryRelation"), v("beneficiaryRelation") || "—"],
                    [tr(d, "insurance.smoker"), v("smoker") ? tr(d, `insurance.${v("smoker")}`) : "—"],
                    [tr(d, "insurance.riskySport"), v("riskySport") ? tr(d, `insurance.${v("riskySport")}`) : "—"],
                    [tr(d, "insurance.healthConditions"), v("healthConditions") || "—"],
                    [tr(d, "insurance.existingInsurance"), v("existingInsurance") || "—"]
                  ].map(([k, val]) => (
                    <div key={k}>
                      <dt className="text-xs muted">{k}</dt>
                      <dd className="font-semibold">{val}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </>
          ) : !confirmed ? (
            <div className="card p-6">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-electric to-violet text-white">
                  <ShieldCheck size={18} />
                </span>
                <div>
                  <h2 className="text-sm font-bold">{tr(d, "insurance.confirmTitle")}</h2>
                  <p className="mt-1 text-xs muted">{tr(d, "insurance.confirmBody")}</p>
                </div>
              </div>
              <div className="mt-4">
                <FormShell action={confirmInsuranceFormAction} submitLabel={tr(d, "insurance.confirmYes")}>
                  <input type="hidden" name="loanId" value={loan.id} />
                </FormShell>
              </div>
              <Link href={`/dashboard/loans/${loan.id}`} className="btn-ghost btn-sm mt-2">{tr(d, "insurance.confirmLater")}</Link>
            </div>
          ) : (
            <div className="card p-6">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-electric to-violet text-white">
                  <Sparkles size={18} />
                </span>
                <div>
                  <h2 className="text-sm font-bold">{tr(d, "insurance.pendingTitle")}</h2>
                  <p className="mt-1 text-xs muted">{tr(d, "insurance.pendingDesc")}</p>
                </div>
              </div>

              <div className="mt-5">
                <FormShell action={submitInsuranceFormAction} submitLabel={tr(d, "insurance.submit")} confirm={{ title: tr(d, "confirm.submitInsurance.title"), body: tr(d, "confirm.submitInsurance.body"), danger: false }}>
                  <input type="hidden" name="loanId" value={loan.id} />

                  <h3 className="text-xs font-bold uppercase tracking-wide muted">{tr(d, "insurance.identity")}</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor="birthDate">{tr(d, "insurance.birthDate")}</label>
                      <input id="birthDate" name="birthDate" type="date" required defaultValue={v("birthDate")} className="input" />
                    </div>
                    <div>
                      <label className="label" htmlFor="birthPlace">{tr(d, "insurance.birthPlace")}</label>
                      <input id="birthPlace" name="birthPlace" required defaultValue={v("birthPlace")} className="input" />
                    </div>
                    <div>
                      <label className="label" htmlFor="nationality">{tr(d, "insurance.nationality")}</label>
                      <input id="nationality" name="nationality" defaultValue={v("nationality", user.country)} className="input" />
                    </div>
                    <div>
                      <label className="label" htmlFor="maritalStatus">{tr(d, "insurance.maritalStatus")}</label>
                      <select id="maritalStatus" name="maritalStatus" required defaultValue={v("maritalStatus", "single")} className="select">
                        {marital.map((m) => (
                          <option key={m} value={m}>{tr(d, `insurance.${m}`)}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <h3 className="pt-2 text-xs font-bold uppercase tracking-wide muted">{tr(d, "insurance.contact")}</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor="phone">{tr(d, "insurance.phone")}</label>
                      <input id="phone" name="phone" required defaultValue={v("phone", user.phone ?? "")} className="input" />
                    </div>
                    <div>
                      <label className="label" htmlFor="email">{tr(d, "insurance.email")}</label>
                      <input id="email" name="email" type="email" defaultValue={v("email", user.email)} className="input" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label" htmlFor="address">{tr(d, "insurance.address")}</label>
                      <input id="address" name="address" required defaultValue={v("address", address?.street ?? "")} className="input" />
                    </div>
                    <div>
                      <label className="label" htmlFor="postalCode">{tr(d, "insurance.postalCode")}</label>
                      <input id="postalCode" name="postalCode" required defaultValue={v("postalCode", address?.postalCode ?? "")} className="input" />
                    </div>
                    <div>
                      <label className="label" htmlFor="city">{tr(d, "insurance.city")}</label>
                      <input id="city" name="city" required defaultValue={v("city", address?.city ?? "")} className="input" />
                    </div>
                    <div>
                      <label className="label" htmlFor="country">{tr(d, "insurance.country")}</label>
                      <input id="country" name="country" required defaultValue={v("country", address?.country ?? user.country)} className="input" />
                    </div>
                  </div>

                  <h3 className="pt-2 text-xs font-bold uppercase tracking-wide muted">{tr(d, "insurance.professional")}</h3>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="label" htmlFor="occupation">{tr(d, "insurance.occupation")}</label>
                      <input id="occupation" name="occupation" required defaultValue={v("occupation", profile?.occupation ?? "")} className="input" />
                    </div>
                    <div>
                      <label className="label" htmlFor="employer">{tr(d, "insurance.employer")}</label>
                      <input id="employer" name="employer" defaultValue={v("employer", profile?.employer ?? "")} className="input" />
                    </div>
                    <div>
                      <label className="label" htmlFor="annualIncome">{tr(d, "insurance.annualIncome")} (€)</label>
                      <input id="annualIncome" name="annualIncome" type="number" min={0} step={100} defaultValue={incomeDefault} className="input" />
                    </div>
                  </div>

                  <h3 className="pt-2 text-xs font-bold uppercase tracking-wide muted">{tr(d, "insurance.beneficiary")}</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor="beneficiaryName">{tr(d, "insurance.beneficiaryName")}</label>
                      <input id="beneficiaryName" name="beneficiaryName" required defaultValue={v("beneficiaryName", `${user.firstName} ${user.lastName}`)} className="input" />
                    </div>
                    <div>
                      <label className="label" htmlFor="beneficiaryRelation">{tr(d, "insurance.beneficiaryRelation")}</label>
                      <input id="beneficiaryRelation" name="beneficiaryRelation" required defaultValue={v("beneficiaryRelation")} className="input" />
                    </div>
                  </div>

                  <h3 className="pt-2 text-xs font-bold uppercase tracking-wide muted">{tr(d, "insurance.health")}</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <span className="label">{tr(d, "insurance.smoker")}</span>
                      <div className="flex gap-4 text-sm">
                        <label className="flex items-center gap-1.5"><input type="radio" name="smoker" value="no" defaultChecked={v("smoker", "no") !== "yes"} className="h-4 w-4 accent-[#3563F5]" />{tr(d, "insurance.no")}</label>
                        <label className="flex items-center gap-1.5"><input type="radio" name="smoker" value="yes" defaultChecked={v("smoker") === "yes"} className="h-4 w-4 accent-[#3563F5]" />{tr(d, "insurance.yes")}</label>
                      </div>
                    </div>
                    <div>
                      <span className="label">{tr(d, "insurance.riskySport")}</span>
                      <div className="flex gap-4 text-sm">
                        <label className="flex items-center gap-1.5"><input type="radio" name="riskySport" value="no" defaultChecked={v("riskySport", "no") !== "yes"} className="h-4 w-4 accent-[#3563F5]" />{tr(d, "insurance.no")}</label>
                        <label className="flex items-center gap-1.5"><input type="radio" name="riskySport" value="yes" defaultChecked={v("riskySport") === "yes"} className="h-4 w-4 accent-[#3563F5]" />{tr(d, "insurance.yes")}</label>
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label" htmlFor="healthConditions">{tr(d, "insurance.healthConditions")}</label>
                      <textarea id="healthConditions" name="healthConditions" rows={3} defaultValue={v("healthConditions")} className="input" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label" htmlFor="existingInsurance">{tr(d, "insurance.existingInsurance")}</label>
                      <input id="existingInsurance" name="existingInsurance" defaultValue={v("existingInsurance")} className="input" />
                    </div>
                  </div>

                  <div className="rounded-xl border border-default p-4 text-xs muted">
                    <p>{tr(d, "insurance.consentText")}</p>
                    <label className="mt-3 flex items-start gap-2 text-sm">
                      <input type="checkbox" name="consent" value="yes" required defaultChecked={v("consent") === "yes"} className="mt-0.5 h-4 w-4 accent-[#3563F5]" />
                      {tr(d, "insurance.consentConfirm")}
                    </label>
                  </div>
                </FormShell>
              </div>
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <Badge tone="blue">{tr(d, "common.envTest")}</Badge>
            <h2 className="mt-3 text-sm font-bold">{tr(d, "insurance.aiTitle")}</h2>
            <ul className="mt-2 space-y-2 text-xs muted leading-relaxed">
              <li>1. {tr(d, "insurance.aiStep1")}</li>
              <li>2. {tr(d, "insurance.aiStep2")}</li>
              <li>3. {tr(d, "insurance.aiStep3")}</li>
            </ul>
          </div>
          <div className="card p-5 text-xs muted leading-relaxed">
            <ShieldCheck size={14} className="mb-2 text-electric" />
            {tr(d, "insurance.disclaimer")}
          </div>
        </aside>
      </div>
    </>
  );
}
