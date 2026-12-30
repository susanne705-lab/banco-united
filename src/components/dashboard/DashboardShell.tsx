import Link from "next/link";
import { Bell } from "lucide-react";
import LogoutButton from "@/components/LogoutButton";
import Logo from "@/components/Logo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ThemeToggle from "@/components/ThemeToggle";
import SidebarNav, { type NavItem } from "@/components/dashboard/SidebarNav";
import { getDictionary, getLocale, tr } from "@/lib/i18n";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function DashboardShell({
  items,
  children,
  unread = 0,
  title,
  userName,
  homeHref = "/dashboard",
  notificationsHref = "/dashboard/notifications"
}: {
  items: NavItem[];
  children: React.ReactNode;
  unread?: number;
  title?: string;
  userName?: string;
  homeHref?: string;
  notificationsHref?: string;
}) {
  const locale = await getLocale();
  const d = getDictionary(locale);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      {/* Barre latérale : panneau sombre premium */}
      <aside className="sidebar-premium sticky top-0 hidden h-screen flex-col overflow-hidden px-4 py-5 text-white lg:flex">
        <div className="pointer-events-none absolute -left-16 -top-24 h-64 w-64 rounded-full bg-electric/30 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-24 -right-10 h-64 w-64 rounded-full bg-violet/25 blur-3xl" aria-hidden />
        <div className="relative px-2">
          <Logo href={homeHref} dark />
        </div>
        <div className="relative mt-7 flex-1 overflow-y-auto pr-1">
          <SidebarNav items={items} />
        </div>
        <div className="relative mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-[11px] leading-relaxed text-white/55">
          <div className="flex items-center gap-2 font-semibold text-white/85">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400 anim-pulse-dot" aria-hidden />
            {tr(d, "common.envTest")}
          </div>
          <p className="mt-1.5">{tr(d, "common.testDisclaimer")}</p>
        </div>
      </aside>

      <div className="relative min-w-0">
        <header
          className="sticky top-0 z-30 border-b border-default px-4 py-3 backdrop-blur-xl sm:px-6"
          style={{ background: "color-mix(in srgb, var(--bg) 82%, transparent)" }}
        >
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <div className="min-w-0 lg:hidden">
              <Logo href={homeHref} compact />
            </div>
            <div className="hidden items-center gap-2 text-sm font-semibold lg:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-electric to-violet" aria-hidden />
              {title ?? tr(d, "nav.dashboard")}
            </div>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <Link
                href={notificationsHref}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-default transition-colors hover:bg-soft"
                aria-label={tr(d, "dashboard.notifications")}
              >
                <Bell size={16} />
                {unread > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-r from-electric to-violet px-1 text-[10px] font-bold text-white">
                    {unread}
                  </span>
                ) : null}
              </Link>
              <LanguageSwitcher />
              <ThemeToggle />
              <Link href="/" className="btn-ghost btn-sm hidden sm:inline-flex">
                {tr(d, "nav.home")}
              </Link>
              {userName ? (
                <div className="hidden items-center gap-2 rounded-xl border border-default bg-soft/70 py-1 pl-1 pr-3 md:flex">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-electric to-violet text-[11px] font-bold text-white">
                    {initials(userName)}
                  </span>
                  <span className="max-w-[140px] truncate text-xs font-semibold">{userName}</span>
                </div>
              ) : null}
              <LogoutButton label={tr(d, "common.logout")} />
            </div>
          </div>
          {/* Navigation mobile */}
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {items.map((it) => (
              <Link
                key={it.href}
                href={it.href}
                className="whitespace-nowrap rounded-lg border border-default px-3 py-1.5 text-xs font-medium muted"
              >
                {it.label}
              </Link>
            ))}
          </div>
        </header>
        <main id="main" className="px-4 py-7 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
