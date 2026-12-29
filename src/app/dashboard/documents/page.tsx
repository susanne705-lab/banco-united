import { Download, FileText, Upload } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { fmtDateTime } from "@/lib/utils";
import { EmptyState, PageTitle, StatusBadge, Alert } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { uploadDocumentAction } from "@/app/dashboard/actions";

export default async function DocumentsPage() {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);

  const [documents, kyc] = await Promise.all([
    prisma.document.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    prisma.kycVerification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } })
  ]);

  return (
    <>
      <PageTitle title={tr(d, "dashboard.documents")} subtitle={tr(d, "dashboard.kycDesc")} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="text-sm font-bold">{tr(d, "dashboard.kycTitle")}</h2>
            <p className="mt-1 text-xs muted">{tr(d, "dashboard.kycDesc")}</p>
            <div className="mt-4">
              <FormShell action={uploadDocumentAction} submitLabel={tr(d, "dashboard.uploadDocument")}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="kind">Type de justificatif</label>
                    <select id="kind" name="kind" className="select" defaultValue="IDENTITY">
                      <option value="IDENTITY">{tr(d, "dashboard.kycIdentity")}</option>
                      <option value="PROOF_OF_ADDRESS">{tr(d, "dashboard.kycAddress")}</option>
                      <option value="INCOME">{tr(d, "dashboard.kycIncome")}</option>
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="file">Fichier (PDF, JPG, PNG — 8 Mo max.)</label>
                    <input id="file" name="file" type="file" required accept=".pdf,.jpg,.jpeg,.png" className="input" />
                  </div>
                </div>
              </FormShell>
            </div>
          </div>

          {documents.length === 0 ? (
            <EmptyState title={tr(d, "dashboard.noDocuments")} />
          ) : (
            <div className="card overflow-hidden">
              <div className="border-b border-default px-5 py-4 text-sm font-bold">{tr(d, "dashboard.documents")}</div>
              <ul className="divide-y" style={{ borderColor: "var(--border)" }}>
                {documents.map((doc) => (
                  <li key={doc.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                    <span className="flex items-center gap-2.5 text-sm">
                      <FileText size={15} className="text-electric" />
                      <span>
                        <span className="block font-medium">{doc.title}</span>
                        <span className="block text-xs muted">
                          {tr(d, `docTypes.${doc.type}`)} · {fmtDateTime(doc.createdAt, locale)} · {(doc.sizeBytes / 1024).toFixed(0)} Ko
                        </span>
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
          )}
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="text-sm font-bold">{tr(d, "dashboard.kycLevel")}</h2>
            <div className="mt-3 text-3xl font-extrabold text-electric">{user.kycLevel}/4</div>
            <ul className="mt-4 space-y-2 text-sm">
              {kyc.slice(0, 8).map((k) => (
                <li key={k.id} className="flex items-center justify-between gap-2">
                  <span className="text-xs">{k.type} · {tr(d, "common.date")} {fmtDateTime(k.createdAt, locale)}</span>
                  <StatusBadge status={k.status} dict={d} />
                </li>
              ))}
            </ul>
          </div>
          {user.kycLevel < 2 ? (
            <Alert kind="warning">
              {tr(d, "dashboard.kycRequired")}
            </Alert>
          ) : null}
          <div className="card p-5 text-xs muted leading-relaxed">
            <Upload size={14} className="mb-2 text-electric" />
            {tr(d, "landing.sec3")}
          </div>
        </aside>
      </div>
    </>
  );
}
