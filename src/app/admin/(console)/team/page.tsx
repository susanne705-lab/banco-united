import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can, ROLE_LABELS, ROLE_PERMISSIONS, PERMISSIONS } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { fmtDateTime } from "@/lib/utils";
import { Alert, Badge, PageTitle, StatusBadge } from "@/components/ui";

export default async function AdminTeam() {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  if (!can(admin, "team.manage")) return <Alert kind="error">{tr(d, "admin.noAccess")}</Alert>;

  const team = await prisma.adminUser.findMany({ orderBy: { createdAt: "asc" }, include: { role: true } });

  return (
    <>
      <PageTitle title={tr(d, "admin.team")} subtitle={`${team.length} ${tr(d, "common.total").toLowerCase()}`} />

      <div className="card overflow-hidden">
        <div className="table-wrap border-0">
          <table className="table">
            <thead>
              <tr>
                <th>Membre</th>
                <th>{tr(d, "auth.email")}</th>
                <th>Rôle</th>
                <th className="text-center">Permissions</th>
                <th>{tr(d, "common.status")}</th>
                <th>Dernière connexion</th>
              </tr>
            </thead>
            <tbody>
              {team.map((m) => (
                <tr key={m.id}>
                  <td className="font-medium">{m.firstName} {m.lastName}</td>
                  <td className="muted">{m.email}</td>
                  <td><Badge tone="violet">{ROLE_LABELS[m.role.key] ?? m.role.label}</Badge></td>
                  <td className="text-center">{ROLE_PERMISSIONS[m.role.key]?.length ?? 0}</td>
                  <td><StatusBadge status={m.status} dict={d} /></td>
                  <td className="whitespace-nowrap muted text-xs">{m.lastLoginAt ? fmtDateTime(m.lastLoginAt, locale) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card mt-6 p-5">
        <h2 className="text-sm font-bold">Matrice des rôles</h2>
        <div className="table-wrap mt-3 border-0">
          <table className="table">
            <thead>
              <tr>
                <th>Permission</th>
                {Object.keys(ROLE_PERMISSIONS).map((r) => (
                  <th key={r} className="text-center text-[10px]">{ROLE_LABELS[r]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries(PERMISSIONS).map(([key, label]) => (
                <tr key={key}>
                  <td className="text-xs">{label}</td>
                  {Object.entries(ROLE_PERMISSIONS).map(([role, perms]) => (
                    <td key={role} className="text-center text-xs">{perms.includes(key as never) ? "✓" : "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
