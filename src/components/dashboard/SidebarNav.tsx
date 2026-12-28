"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BadgeEuro,
  Bell,
  CreditCard,
  FileText,
  LayoutDashboard,
  Landmark,
  ListChecks,
  MessageSquare,
  Receipt,
  Settings,
  ShieldCheck,
  User,
  Wallet,
  CalendarClock
} from "lucide-react";
import type { ReactNode } from "react";

export type NavItem = { href: string; label: string; icon: string; badge?: number };

const ICONS: Record<string, ReactNode> = {
  overview: <LayoutDashboard size={17} />,
  loans: <Landmark size={17} />,
  simulator: <BadgeEuro size={17} />,
  schedule: <CalendarClock size={17} />,
  cards: <CreditCard size={17} />,
  accounts: <Wallet size={17} />,
  transactions: <ListChecks size={17} />,
  repayments: <Receipt size={17} />,
  documents: <FileText size={17} />,
  messages: <MessageSquare size={17} />,
  notifications: <Bell size={17} />,
  profile: <User size={17} />,
  security: <ShieldCheck size={17} />,
  settings: <Settings size={17} />
};

export default function SidebarNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="space-y-1" aria-label="Navigation">
      {items.map((item) => {
        const active = item.href === pathname || (item.href !== "/dashboard" && item.href !== "/admin" && pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            className={
              "group flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 " +
              (active
                ? "bg-gradient-to-r from-electric to-violet text-white shadow-[0_10px_24px_-12px_rgba(53,99,245,0.9)]"
                : "text-white/60 hover:bg-white/[0.07] hover:text-white")
            }
            aria-current={active ? "page" : undefined}
          >
            <span className={active ? "text-white" : "text-white/55 transition-colors group-hover:text-white"}>{ICONS[item.icon]}</span>
            <span className="flex-1 truncate">{item.label}</span>
            {item.badge ? (
              <span className="rounded-full bg-electric px-1.5 py-0.5 text-[10px] font-bold text-white">{item.badge}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
