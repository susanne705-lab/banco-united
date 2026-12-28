import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import DashboardShell from "@/components/dashboard/DashboardShell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);

  const unread = await prisma.notification.count({ where: { userId: user.id, readAt: null } });

  const items = [
    { href: "/dashboard", label: tr(d, "dashboard.overview"), icon: "overview" },
    { href: "/dashboard/loans", label: tr(d, "dashboard.myLoans"), icon: "loans" },
    { href: "/dashboard/simulator", label: tr(d, "dashboard.simulator"), icon: "simulator" },
    { href: "/dashboard/schedule", label: tr(d, "dashboard.schedule"), icon: "schedule" },
    { href: "/dashboard/repayments", label: tr(d, "dashboard.repayments"), icon: "repayments" },
    { href: "/dashboard/cards", label: tr(d, "dashboard.cards"), icon: "cards" },
    { href: "/dashboard/accounts", label: tr(d, "dashboard.accounts"), icon: "accounts" },
    { href: "/dashboard/transactions", label: tr(d, "dashboard.transactions"), icon: "transactions" },
    { href: "/dashboard/documents", label: tr(d, "dashboard.documents"), icon: "documents" },
    { href: "/dashboard/messages", label: tr(d, "dashboard.messages"), icon: "messages" },
    { href: "/dashboard/notifications", label: tr(d, "dashboard.notifications"), icon: "notifications", badge: unread },
    { href: "/dashboard/profile", label: tr(d, "dashboard.profile"), icon: "profile" },
    { href: "/dashboard/security", label: tr(d, "dashboard.security"), icon: "security" },
    { href: "/dashboard/settings", label: tr(d, "dashboard.settings"), icon: "settings" }
  ];

  return (
    <DashboardShell items={items} unread={unread} userName={`${user.firstName} ${user.lastName}`}>
      {children}
    </DashboardShell>
  );
}
