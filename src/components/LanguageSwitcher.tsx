"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Globe } from "lucide-react";
import { LOCALES, LOCALE_LABELS } from "@/lib/i18n.shared";
import { useLocale } from "@/components/LocaleProvider";

export default function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const change = async (next: string) => {
    await fetch("/api/locale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: next })
    });
    startTransition(() => router.refresh());
  };

  return (
    <label className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-sm border border-default" title="Language">
      <Globe size={15} className="text-muted" />
      <select
        aria-label="Language"
        value={locale}
        disabled={pending}
        onChange={(e) => change(e.target.value)}
        className="bg-transparent text-sm font-medium outline-none cursor-pointer"
        style={{ color: "var(--text)" }}
      >
        {LOCALES.map((l) => (
          <option key={l} value={l} style={{ color: "#172033" }}>
            {LOCALE_LABELS[l]}
          </option>
        ))}
      </select>
    </label>
  );
}
