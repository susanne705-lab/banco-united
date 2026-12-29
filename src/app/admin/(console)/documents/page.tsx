import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { fmtDateTime } from "@/lib/utils";
import { Alert, PageTitle, StatusBadge } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { documentStatusAction } from "@/app/admin/actions";

export default async function AdminDocuments() {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  if (!can(admin, "documents.view")) return <Alert kind="error">{tr(d, "admin.noAccess")}</Alert>;
  const canManage = can(admin, "documents.manage");

  const docs = await prisma.document.findMany({
    orderBy: { createdAt: "desc" },
    take: 150,
    include: { user: true, loan: true }
  });

  return (
    <>
      <PageTitle title={tr(d, "admin.documents")} subtitle={`${docs.length} ${tr(d, "common.total").toLowerCase()}`} />
      <div className="card overflow-hidden">
        <div className="table-wrap border-0">
          <table className="table">
            <thead>
              <tr>
                <th>Référence</th>
                <th>Titre</th>
                <th>{tr(d, "admin.client")}</th>
                <th>Type</th>
                <th>Langue</th>
                <th>{tr(d, "common.status")}</th>
                <th>{tr(d, "common.date")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {docs.map((doc) => (
                <tr key={doc.id}>
                  <td className="text-xs">{doc.reference}</td>
                  <td className="font-medium">{doc.title}</td>
                  <td>{doc.user.firstName} {doc.user.lastName}</td>
                  <td className="text-xs muted">{doc.type}</td>
                  <td>{doc.language.toUpperCase()}</td>
                  <td><StatusBadge status={doc.status} dict={d} /></td>
                  <td className="whitespace-nowrap muted">{fmtDateTime(doc.createdAt, locale)}</td>
                  <td className="text-right">
                    <div className="flex justify-end gap-2">
                      <a href={`/api/documents/${doc.id}`} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">{tr(d, "common.view")}</a>
                      {canManage ? (
                        <div className="inline-block">
                          <FormShell action={documentStatusAction} submitLabel={tr(d, "admin.send")} submitClassName="btn-primary btn-sm" confirm={{ title: tr(d, "confirm.sendDoc.title"), body: tr(d, "confirm.sendDoc.body"), danger: false }}>
                            <input type="hidden" name="documentId" value={doc.id} />
                            <input type="hidden" name="status" value="SENT" />
                          </FormShell>
                        </div>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
