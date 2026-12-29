import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { fmtDateTime } from "@/lib/utils";
import { formatMoney } from "@/lib/money";
import { Alert, Badge, PageTitle, StatusBadge } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { aiAnalyzeAction, aiDocStatusAction, aiGenerateAction } from "@/app/admin/actions";
import { AI_DOC_LABELS, type ParsedParams } from "@/lib/ai";

const DOC_TYPES = ["LOAN_PROPOSAL", "AMORTIZATION_SCHEDULE", "FEE_DETAIL", "REQUIREMENT_LIST", "APPLICATION_SUMMARY", "LOAN_CONTRACT"] as const;

export default async function AdminAi({ searchParams }: { searchParams: Promise<{ a?: string }> }) {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  if (!can(admin, "ai.use")) return <Alert kind="error">{tr(d, "admin.noAccess")}</Alert>;

  const sp = await searchParams;
  const selectedId = sp.a;

  const history = await prisma.aiAnalysis.findMany({ orderBy: { createdAt: "desc" }, take: 15 });
  const analysis = selectedId
    ? await prisma.aiAnalysis.findUnique({
        where: { id: selectedId },
        include: { documents: { orderBy: { createdAt: "desc" } } }
      })
    : null;

  const params = (analysis?.parameters ?? null) as ParsedParams | null;
  const result = (analysis?.result ?? null) as
    | { quote: { principalCents: number; months: number; annualRateBps: number; monthlyPaymentCents: number; totalInterestCents: number; totalRepayableCents: number; effectiveAnnualRatePct: number | null } | null; notes: string[] }
    | null;

  const examples = [
    "Prépare une proposition indicative pour un client qui souhaite emprunter 50 000 € sur 24 mois avec un taux annuel de 2 %.",
    "Simulation pour 12 000 € sur 36 mois à 2 % avec assurance 25 €/mois.",
    "Projet de contrat pour 20 000 € sur 48 mois à 2 % — client M. Dupont."
  ];

  return (
    <>
      <PageTitle title={tr(d, "admin.ai")} subtitle={tr(d, "admin.aiDisclaimer")} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="text-sm font-bold">{tr(d, "admin.aiNew")}</h2>
            <div className="mt-3">
              <FormShell action={aiAnalyzeAction} submitLabel={tr(d, "admin.aiAnalyze")} submitClassName="btn-primary">
                <textarea
                  name="prompt"
                  rows={3}
                  required
                  placeholder={tr(d, "admin.aiPlaceholder")}
                  className="textarea"
                  defaultValue={analysis?.prompt ?? ""}
                />
              </FormShell>
            </div>
            <div className="mt-4 space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wide muted">{tr(d, "admin.aiExamples")}</div>
              {examples.map((ex) => (
                <div key={ex} className="card-soft px-3 py-2 text-xs muted">{ex}</div>
              ))}
            </div>
          </div>

          {analysis ? (
            <>
              <div className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold">{tr(d, "admin.aiParameters")}</h2>
                  <span className="text-xs muted">{analysis.reference} · {fmtDateTime(analysis.createdAt, locale)}</span>
                </div>
                <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs muted">{tr(d, "simulator.amount")}</dt>
                    <dd className="font-semibold">{params?.amountCents ? formatMoney(params.amountCents, locale) : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs muted">{tr(d, "simulator.duration")}</dt>
                    <dd className="font-semibold">{params?.months ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs muted">{tr(d, "simulator.rate")}</dt>
                    <dd className="font-semibold">{params?.annualRateBps ? `${(params.annualRateBps / 100).toFixed(2)} %` : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs muted">{tr(d, "simulator.insurance")}</dt>
                    <dd className="font-semibold">{params?.insuranceMonthlyCents ? formatMoney(params.insuranceMonthlyCents, locale) : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs muted">Client</dt>
                    <dd className="font-semibold">{params?.clientName ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs muted">Intention</dt>
                    <dd><Badge tone="violet">{analysis.intent ?? "—"}</Badge></dd>
                  </div>
                </dl>

                {analysis.missingInfo.length > 0 ? (
                  <div className="mt-4">
                    <Alert kind="warning">
                      <strong>{tr(d, "admin.aiMissingInfo")} :</strong> {analysis.missingInfo.join(" · ")}
                    </Alert>
                  </div>
                ) : null}

                {result?.quote ? (
                  <div className="mt-5">
                    <h3 className="text-sm font-bold">{tr(d, "admin.aiResult")}</h3>
                    <div className="mt-3 grid gap-4 sm:grid-cols-4">
                      <div className="card-soft p-3">
                        <div className="text-[11px] muted">{tr(d, "simulator.monthly")}</div>
                        <div className="text-lg font-bold tabular-nums">{formatMoney(result.quote.monthlyPaymentCents, locale)}</div>
                      </div>
                      <div className="card-soft p-3">
                        <div className="text-[11px] muted">{tr(d, "simulator.totalInterest")}</div>
                        <div className="text-lg font-bold tabular-nums">{formatMoney(result.quote.totalInterestCents ?? 0, locale)}</div>
                      </div>
                      <div className="card-soft p-3">
                        <div className="text-[11px] muted">{tr(d, "simulator.totalRepayable")}</div>
                        <div className="text-lg font-bold tabular-nums">{formatMoney(result.quote.totalRepayableCents ?? 0, locale)}</div>
                      </div>
                      <div className="card-soft p-3">
                        <div className="text-[11px] muted">{tr(d, "simulator.effectiveRate")}</div>
                        <div className="text-lg font-bold tabular-nums">
                          {result.quote.effectiveAnnualRatePct != null ? `${result.quote.effectiveAnnualRatePct.toFixed(2)} %` : "—"}
                        </div>
                      </div>
                    </div>
                    {result.notes?.length ? (
                      <ul className="mt-3 space-y-1 text-xs muted">
                        {result.notes.map((n) => (
                          <li key={n}>• {n}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : null}

                <div className="mt-5 border-t border-default pt-4">
                  <h3 className="text-sm font-bold">{tr(d, "admin.aiGenerate")}</h3>
                  <div className="mt-3">
                    <FormShell action={aiGenerateAction} submitLabel={tr(d, "admin.aiGenerate")} submitClassName="btn-primary btn-sm">
                      <input type="hidden" name="analysisId" value={analysis.id} />
                      <div className="grid gap-3 sm:grid-cols-2">
                        <select name="type" className="select" defaultValue="LOAN_PROPOSAL">
                          {DOC_TYPES.map((t) => (
                            <option key={t} value={t}>{AI_DOC_LABELS[t]}</option>
                          ))}
                        </select>
                        <select name="language" className="select" defaultValue="fr">
                          <option value="fr">Français</option>
                          <option value="en">English</option>
                          <option value="es">Español</option>
                          <option value="de">Deutsch</option>
                        </select>
                      </div>
                    </FormShell>
                  </div>
                </div>
              </div>

              {analysis.documents.length > 0 ? (
                <div className="card overflow-hidden">
                  <div className="border-b border-default px-5 py-4 text-sm font-bold">{tr(d, "admin.aiDocuments")}</div>
                  <ul className="divide-y" style={{ borderColor: "var(--border)" }}>
                    {analysis.documents.map((doc) => (
                      <li key={doc.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
                        <div>
                          <div className="font-medium">{doc.title}</div>
                          <div className="text-xs muted">{doc.language.toUpperCase()} · {fmtDateTime(doc.createdAt, locale)}</div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={doc.status} dict={d} />
                          <a href={`/api/admin/ai-docs/${doc.id}`} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">{tr(d, "admin.preview")}</a>
                          {doc.status === "DRAFT" || doc.status === "CHANGES_REQUIRED" ? (
                            <div className="inline-block">
                              <FormShell action={aiDocStatusAction} submitLabel={tr(d, "admin.validate")} submitClassName="btn-primary btn-sm">
                                <input type="hidden" name="docId" value={doc.id} />
                                <input type="hidden" name="status" value="VALIDATED" />
                              </FormShell>
                            </div>
                          ) : null}
                          {doc.status === "VALIDATED" ? (
                            <div className="inline-block">
                              <FormShell action={aiDocStatusAction} submitLabel={tr(d, "admin.send")} submitClassName="btn-primary btn-sm" confirm={{ title: tr(d, "confirm.sendDoc.title"), body: tr(d, "confirm.sendDoc.body"), danger: false }}>
                                <input type="hidden" name="docId" value={doc.id} />
                                <input type="hidden" name="status" value="SENT" />
                              </FormShell>
                            </div>
                          ) : null}
                          {doc.status === "SENT" ? (
                            <div className="inline-block">
                              <FormShell action={aiDocStatusAction} submitLabel={tr(d, "admin.archive")} submitClassName="btn-secondary btn-sm" confirm={{ title: tr(d, "confirm.archiveDoc.title"), body: tr(d, "confirm.archiveDoc.body"), danger: true }}>
                                <input type="hidden" name="docId" value={doc.id} />
                                <input type="hidden" name="status" value="ARCHIVED" />
                              </FormShell>
                            </div>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </>
          ) : null}
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="text-sm font-bold">{tr(d, "admin.aiHistory")}</h2>
            <ul className="mt-3 space-y-2.5">
              {history.map((h) => (
                <li key={h.id}>
                  <Link href={`/admin/ai?a=${h.id}`} className={`block rounded-xl px-3 py-2 text-xs ${h.id === selectedId ? "bg-electric-50 text-electric-700 dark:bg-electric/15" : "hover:bg-soft"}`}>
                    <div className="font-semibold">{h.reference}</div>
                    <div className="mt-0.5 line-clamp-2 muted">{h.prompt}</div>
                    <div className="mt-1 muted">{fmtDateTime(h.createdAt, locale)}</div>
                  </Link>
                </li>
              ))}
              {history.length === 0 ? <li className="text-xs muted">{tr(d, "common.empty")}</li> : null}
            </ul>
          </div>
          <div className="card p-5 text-xs muted leading-relaxed">{tr(d, "admin.aiDisclaimer")}</div>
        </aside>
      </div>
    </>
  );
}
