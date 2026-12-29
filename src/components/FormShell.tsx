"use client";

import { useActionState, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AlertTriangle, X } from "lucide-react";
import SubmitButton from "@/components/SubmitButton";
import { useT } from "@/components/LocaleProvider";

type State = { ok?: boolean; error?: string; message?: string; code?: string; secret?: string };

export type ConfirmOptions = {
  title: string;
  body: string;
  label?: string;
  danger?: boolean;
};

export default function FormShell({
  action,
  submitLabel,
  children,
  className = "space-y-4",
  hideSubmit = false,
  submitClassName = "btn-primary w-full",
  confirm
}: {
  action: (state: State, formData: FormData) => Promise<State>;
  submitLabel: string;
  children: ReactNode;
  className?: string;
  hideSubmit?: boolean;
  submitClassName?: string;
  confirm?: ConfirmOptions;
}) {
  const t = useT();
  const [state, formAction] = useActionState<State, FormData>(action, {});
  const formRef = useRef<HTMLFormElement>(null);
  const bypass = useRef(false);
  const [asking, setAsking] = useState(false);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    if (!confirm || bypass.current) {
      bypass.current = false;
      return;
    }
    e.preventDefault();
    setAsking(true);
  }

  function accept() {
    setAsking(false);
    bypass.current = true;
    formRef.current?.requestSubmit();
  }

  return (
    <>
      <form ref={formRef} action={formAction} className={className} onSubmit={onSubmit}>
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
      {asking && confirm ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAsking(false);
          }}
        >
          <div className="card relative w-full max-w-md p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setAsking(false)}
              aria-label={t("common.cancel")}
              className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
            >
              <X size={16} />
            </button>
            <span
              className={`grid h-11 w-11 place-items-center rounded-xl text-white ${
                confirm.danger ? "bg-gradient-to-br from-rose-500 to-red-600" : "bg-gradient-to-br from-electric to-violet"
              }`}
            >
              <AlertTriangle size={20} />
            </span>
            <h2 id="confirm-dialog-title" className="mt-4 text-lg font-extrabold tracking-tight">
              {confirm.title}
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm muted leading-relaxed">{confirm.body}</p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" className="btn-secondary" onClick={() => setAsking(false)}>
                {t("common.cancel")}
              </button>
              <button type="button" className={confirm.danger ? "btn-danger" : "btn-primary"} onClick={accept}>
                {confirm.label ?? submitLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
