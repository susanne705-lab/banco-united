import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { fmtDateTime } from "@/lib/utils";
import { Alert, PageTitle, Badge } from "@/components/ui";

export default async function AdminAudit() {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  if (!can(admin, "audit.view")) return <Alert kind="error">{tr(d, "admin.noAccess")}</Alert>;

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { admin: true, user: true }
  });

  return (
    <>
      <PageTitle title={tr(d, "admin.audit")} subtitle={`${logs.length} ${tr(d, "common.total").toLowerCase()}`} />
      <div className="card overflow-hidden">
        <div className="table-wrap border-0">
          <table className="table">
            <thead>
              <tr>
                <th>{tr(d, "common.date")}</th>
                <th>Acteur</th>
                <th>Action</th>
                <th>Entité</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap muted text-xs">{fmtDateTime(l.createdAt, locale)}</td>
                  <td className="text-xs">
                    <Badge tone={l.actorType === "ADMIN" ? "violet" : l.actorType === "SYSTEM" ? "neutral" : "blue"}>{l.actorType}</Badge>{" "}
                    {l.admin ? `${l.admin.firstName} ${l.admin.lastName}` : l.user ? `${l.user.firstName} ${l.user.lastName}` : "—"}
                  </td>
                  <td className="font-medium">{l.action}</td>
                  <td className="text-xs muted">{l.entityType}{l.entityId ? ` · ${l.entityId.slice(0, 10)}` : ""}</td>
                  <td className="text-xs muted">{l.ip ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
