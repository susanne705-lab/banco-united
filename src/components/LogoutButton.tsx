"use client";

import { LogOut } from "lucide-react";
import { logoutAction } from "@/app/auth-actions";

export default function LogoutButton({ label, className = "btn-ghost btn-sm" }: { label?: string; className?: string }) {
  return (
    <form action={logoutAction} className="shrink-0">
      <button type="submit" className={className} title={label} aria-label={label}>
        <LogOut size={14} />
        {label ? <span className="hidden sm:inline">{label}</span> : null}
      </button>
    </form>
  );
}
