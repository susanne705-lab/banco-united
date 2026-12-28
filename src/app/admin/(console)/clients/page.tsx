import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { fmtDate } from "@/lib/utils";
import { Alert, Badge, PageTitle, StatusBadge } from "@/components/ui";

export default async function AdminClients() {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  if (!can(admin, "clients.view")) return <Alert kind="error">{tr(d, "admin.noAccess")}</Alert>;

  const clients = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { _count: { select: { loanApplications: true, cards: true, documents: true } } }
  });

  return (
    <>
      <PageTitle title={tr(d, "admin.clients")} subtitle={`${clients.length} ${tr(d, "common.total").toLowerCase()}`} />
      <div className="card overflow-hidden">
        <div className="table-wrap border-0">
          <table className="table">
            <thead>
              <tr>
                <th>Client</th>
                <th>{tr(d, "auth.email")}</th>
                <th>{tr(d, "auth.country")}</th>
                <th className="text-center">KYC</th>
                <th className="text-center">{tr(d, "admin.loans")}</th>
                <th>{tr(d, "common.status")}</th>
                <th>{tr(d, "common.date")}</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id}>
                  <td className="font-medium">
                    <Link href={`/admin/clients/${c.id}`} className="link">{c.firstName} {c.lastName}</Link>
                  </td>
                  <td className="muted">{c.email}</td>
                  <td>{c.country}</td>
                  <td className="text-center">
                    <Badge tone={c.kycLevel >= 2 ? "green" : "amber"}>{c.kycLevel}/4</Badge>
                  </td>
                  <td className="text-center">{c._count.loanApplications}</td>
                  <td><StatusBadge status={c.status} dict={d} /></td>
                  <td className="whitespace-nowrap muted">{fmtDate(c.createdAt, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
