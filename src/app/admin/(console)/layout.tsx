import { requireAdmin } from "@/lib/auth";
import { can, permissionsFor } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import DashboardShell from "@/components/dashboard/DashboardShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  const perms = permissionsFor(admin);

  const items = [
    { href: "/admin", label: tr(d, "admin.console"), icon: "overview", perm: "stats.view" },
    { href: "/admin/clients", label: tr(d, "admin.clients"), icon: "profile", perm: "clients.view" },
    { href: "/admin/kyc", label: tr(d, "admin.kyc"), icon: "security", perm: "kyc.view" },
    { href: "/admin/loans", label: tr(d, "admin.loans"), icon: "loans", perm: "loans.view" },
    { href: "/admin/disbursements", label: tr(d, "admin.disbursements"), icon: "repayments", perm: "disbursements.view" },
    { href: "/admin/repayments", label: tr(d, "admin.repayments"), icon: "schedule", perm: "repayments.view" },
    { href: "/admin/cards", label: tr(d, "admin.cards"), icon: "cards", perm: "cards.view" },
    { href: "/admin/fees", label: tr(d, "admin.fees"), icon: "transactions", perm: "fees.view" },
    { href: "/admin/documents", label: tr(d, "admin.documents"), icon: "documents", perm: "documents.view" },
    { href: "/admin/messages", label: tr(d, "admin.messages"), icon: "messages", perm: "messages.view" },
    { href: "/admin/ai", label: tr(d, "admin.ai"), icon: "simulator", perm: "ai.use" },
    { href: "/admin/settings", label: tr(d, "admin.settings"), icon: "settings", perm: "settings.manage" },
    { href: "/admin/audit", label: tr(d, "admin.audit"), icon: "notifications", perm: "audit.view" },
    { href: "/admin/team", label: tr(d, "admin.team"), icon: "accounts", perm: "team.manage" }
  ].filter((i) => perms.has(i.perm as never));

  return (
    <DashboardShell items={items} title={tr(d, "admin.console")} userName={`${admin.firstName} ${admin.lastName}`} homeHref="/admin" notificationsHref="/admin/notifications">
      {children}
    </DashboardShell>
  );
}
