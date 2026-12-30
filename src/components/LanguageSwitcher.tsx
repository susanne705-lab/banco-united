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
    <label className="inline-flex min-w-0 items-center gap-1 rounded-xl border border-default px-1.5 py-1.5 text-sm sm:gap-1.5 sm:px-2" title="Language">
      <Globe size={15} className="hidden shrink-0 text-muted sm:block" />
      <select
        aria-label="Language"
        value={locale}
        disabled={pending}
        onChange={(e) => change(e.target.value)}
        className="min-w-0 max-w-[74px] cursor-pointer bg-transparent text-xs font-medium outline-none sm:max-w-none sm:text-sm"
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
