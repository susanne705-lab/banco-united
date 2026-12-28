"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LayoutDashboard, Menu, X } from "lucide-react";
import Logo from "@/components/Logo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ThemeToggle from "@/components/ThemeToggle";

type Item = { href: string; label: string };

export default function SiteHeaderBar({
  items,
  loginLabel,
  registerLabel,
  dashboardLabel,
  menuLabel,
  signedIn
}: {
  items: Item[];
  loginLabel: string;
  registerLabel: string;
  dashboardLabel: string;
  menuLabel: string;
  signedIn: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Fermer le menu mobile à chaque changement de page
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Ombre portée dès que la page défile
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isActive = (href: string) => {
    const path = href.split("#")[0];
    if (path === "/") return pathname === "/";
    return pathname === path || pathname.startsWith(path + "/");
  };

  return (
    <header
      className={
        "sticky top-0 z-40 border-b backdrop-blur-xl transition-shadow duration-300 " +
        (scrolled ? "border-default/80 shadow-[0_10px_30px_-18px_rgba(16,24,40,0.35)]" : "border-default/70")
      }
      style={{ background: "color-mix(in srgb, var(--bg) 84%, transparent)" }}
    >
      <div className="container-page flex h-[68px] items-center justify-between gap-4">
        <Logo />

        {/* Navigation bureau */}
        <nav className="hidden items-center gap-0.5 rounded-2xl border border-default/60 bg-soft/60 p-1 xl:flex" aria-label="Main">
          {items.map((it) => {
            const active = isActive(it.href);
            return (
              <Link
                key={it.href}
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={
                  "nav-underline whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition-colors " +
                  (active ? "text-electric shadow-sm" : "muted hover:text-electric")
                }
                style={active ? { background: "var(--bg)" } : undefined}
              >
                {it.label}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <LanguageSwitcher />
          </div>
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>

          {signedIn ? (
            <Link href="/dashboard" className="btn-primary btn-sm hidden whitespace-nowrap sm:inline-flex">
              <LayoutDashboard size={14} /> {dashboardLabel}
            </Link>
          ) : (
            <>
              <Link href="/login" className="link hidden whitespace-nowrap px-2 text-sm font-semibold sm:inline-block">
                {loginLabel}
              </Link>
              <Link href="/register" className="btn-primary btn-sm hidden whitespace-nowrap sm:inline-flex">
                {registerLabel}
              </Link>
            </>
          )}

          {/* Menu mobile */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={menuLabel}
            aria-expanded={open}
            aria-controls="mobile-nav"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-default transition-colors hover:bg-soft xl:hidden"
          >
            {open ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </div>

      {/* Panneau mobile */}
      {open ? (
        <div
          id="mobile-nav"
          className="anim-slide-down border-t border-default/70 xl:hidden"
          style={{ background: "color-mix(in srgb, var(--bg) 96%, transparent)" }}
        >
          <nav className="container-page flex flex-col gap-1 py-4" aria-label="Main">
            {items.map((it) => {
              const active = isActive(it.href);
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  aria-current={active ? "page" : undefined}
                  className={
                    "rounded-xl px-3 py-2.5 text-sm font-medium transition-colors " +
                    (active ? "bg-soft text-electric" : "hover:bg-soft")
                  }
                >
                  {it.label}
                </Link>
              );
            })}
          </nav>
          <div className="container-page flex flex-wrap items-center gap-2 border-t border-default/70 py-4">
            <LanguageSwitcher />
            <ThemeToggle />
            <div className="ml-auto flex items-center gap-2">
              {signedIn ? (
                <Link href="/dashboard" className="btn-primary btn-sm whitespace-nowrap">
                  <LayoutDashboard size={14} /> {dashboardLabel}
                </Link>
              ) : (
                <>
                  <Link href="/login" className="btn-secondary btn-sm whitespace-nowrap">
                    {loginLabel}
                  </Link>
                  <Link href="/register" className="btn-primary btn-sm whitespace-nowrap">
                    {registerLabel}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
