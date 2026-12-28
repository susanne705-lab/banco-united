import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { fmtDateTime } from "@/lib/utils";
import { EmptyState, PageTitle, Badge } from "@/components/ui";
import { markNotificationsReadAction } from "@/app/dashboard/actions";
import SubmitButton from "@/components/SubmitButton";

export default async function NotificationsPage() {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100
  });

  return (
    <>
      <PageTitle
        title={tr(d, "dashboard.notifications")}
        actions={
          <form action={markNotificationsReadAction}>
            <SubmitButton className="btn-secondary btn-sm">{tr(d, "dashboard.markAllRead")}</SubmitButton>
          </form>
        }
      />

      {notifications.length === 0 ? (
        <EmptyState title={tr(d, "dashboard.noNotifications")} />
      ) : (
        <ul className="space-y-3">
          {notifications.map((n) => (
            <li key={n.id} className={`card p-4 ${n.readAt ? "" : "border-electric/40"}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {!n.readAt ? <span className="h-2 w-2 rounded-full bg-electric" aria-label="unread" /> : null}
                  <span className="text-sm font-semibold">{n.title}</span>
                  <Badge tone="neutral">{n.type}</Badge>
                </div>
                <span className="text-xs muted">{fmtDateTime(n.createdAt, locale)}</span>
              </div>
              <p className="mt-1.5 text-sm muted">{n.body}</p>
              {n.link ? (
                <Link href={n.link} className="mt-2 inline-block text-xs link">
                  {tr(d, "common.view")} →
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
