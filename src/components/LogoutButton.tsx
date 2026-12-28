"use client";

import { LogOut } from "lucide-react";
import { logoutAction } from "@/app/auth-actions";

export default function LogoutButton({ label, className = "btn-ghost btn-sm" }: { label?: string; className?: string }) {
  return (
    <form action={logoutAction}>
      <button type="submit" className={className} title={label}>
        <LogOut size={14} />
        {label ? <span>{label}</span> : null}
      </button>
    </form>
  );
}
