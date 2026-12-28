import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { fmtDateTime } from "@/lib/utils";
import { Alert, EmptyState, PageTitle, StatusBadge } from "@/components/ui";

export default async function AdminMessages() {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  if (!can(admin, "messages.view")) return <Alert kind="error">{tr(d, "admin.noAccess")}</Alert>;

  const conversations = await prisma.conversation.findMany({
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { user: true, _count: { select: { messages: true } }, messages: { orderBy: { createdAt: "desc" }, take: 1 } }
  });

  return (
    <>
      <PageTitle title={tr(d, "admin.messages")} subtitle={`${conversations.length} ${tr(d, "common.total").toLowerCase()}`} />
      {conversations.length === 0 ? (
        <EmptyState title={tr(d, "common.empty")} />
      ) : (
        <div className="card overflow-hidden">
          <div className="table-wrap border-0">
            <table className="table">
              <thead>
                <tr>
                  <th>{tr(d, "admin.client")}</th>
                  <th>Sujet</th>
                  <th>Dernier message</th>
                  <th>{tr(d, "common.status")}</th>
                  <th>{tr(d, "common.date")}</th>
                </tr>
              </thead>
              <tbody>
                {conversations.map((c) => (
                  <tr key={c.id}>
                    <td>{c.user.firstName} {c.user.lastName}</td>
                    <td><Link href={`/admin/messages/${c.id}`} className="link font-medium">{c.subject}</Link></td>
                    <td className="max-w-xs truncate text-xs muted">{c.messages[0]?.body ?? ""}</td>
                    <td><StatusBadge status={c.status} dict={d} /></td>
                    <td className="whitespace-nowrap muted">{fmtDateTime(c.updatedAt, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
