"use client";

import { useActionState, type ReactNode } from "react";
import SubmitButton from "@/components/SubmitButton";
import { useT } from "@/components/LocaleProvider";

type State = { ok?: boolean; error?: string; message?: string; code?: string; secret?: string };

export default function FormShell({
  action,
  submitLabel,
  children,
  className = "space-y-4",
  hideSubmit = false,
  submitClassName = "btn-primary w-full"
}: {
  action: (state: State, formData: FormData) => Promise<State>;
  submitLabel: string;
  children: ReactNode;
  className?: string;
  hideSubmit?: boolean;
  submitClassName?: string;
}) {
  const t = useT();
  const [state, formAction] = useActionState<State, FormData>(action, {});

  return (
    <form action={formAction} className={className}>
      {state?.error ? (
        <div className="rounded-xl border border-rose-300/60 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
          {t(state.error)}
        </div>
      ) : null}
      {state?.ok && state?.message ? (
        <div className="rounded-xl border border-emerald-300/50 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
          {t(state.message)}
        </div>
      ) : null}
      {state?.secret ? (
        <div className="rounded-xl border border-electric/30 bg-electric-50 px-4 py-3 text-xs text-electric-700 dark:bg-electric/10 dark:text-electric-100">
          <div className="font-semibold">{t("auth.twoFactorSecret")}</div>
          <code className="mt-1 block break-all font-mono text-sm">{state.secret}</code>
        </div>
      ) : null}
      {state?.code ? (
        <div className="rounded-xl border border-electric/30 bg-electric-50 px-4 py-3 text-xs text-electric-700 dark:bg-electric/10 dark:text-electric-100">
          <div className="font-semibold">{t("common.envTest")}</div>
          <code className="mt-1 block break-all font-mono text-sm">{state.code}</code>
        </div>
      ) : null}
      {children}
      {hideSubmit ? null : <SubmitButton className={submitClassName} pendingLabel={t("common.loading")}>{submitLabel}</SubmitButton>}
    </form>
  );
}
