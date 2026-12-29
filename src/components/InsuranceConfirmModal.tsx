"use client";

import { useActionState, useEffect, useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import { confirmInsuranceFormAction } from "@/app/dashboard/actions";
import { useT } from "@/components/LocaleProvider";

type State = { ok?: boolean; error?: string };

/**
 * Pop-up de confirmation affiché avant de recevoir le formulaire d'assurance :
 * le client confirme explicitement, puis le formulaire lui est transmis.
 */
export default function InsuranceConfirmModal({ loanId, reference }: { loanId: string; reference: string }) {
  const t = useT();
  const [open, setOpen] = useState(true);
  const [state, formAction, pending] = useActionState<State, FormData>(confirmInsuranceFormAction, {});

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-4 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="insurance-confirm-title"
    >
      <div className="card relative w-full max-w-md p-6 shadow-2xl">
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label={t("insurance.confirmLater")}
          className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
        >
          <X size={16} />
        </button>
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-electric to-violet text-white">
          <ShieldCheck size={20} />
        </span>
        <h2 id="insurance-confirm-title" className="mt-4 text-lg font-extrabold tracking-tight">
          {t("insurance.confirmTitle")}
        </h2>
        <p className="mt-2 text-sm muted leading-relaxed">{t("insurance.confirmBody")}</p>
        <p className="mt-2 text-xs muted">
          {t("insurance.formReference")} : <span className="font-mono">{reference}</span>
        </p>
        {state?.error ? (
          <p className="mt-3 rounded-xl border border-rose-300/60 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
            {t(state.error)}
          </p>
        ) : null}
        <form action={formAction} className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
          <input type="hidden" name="loanId" value={loanId} />
          <button type="submit" className="btn-primary w-full sm:w-auto" disabled={pending}>
            {pending ? t("common.loading") : t("insurance.confirmYes")}
          </button>
          <button type="button" className="btn-secondary w-full sm:w-auto" onClick={() => setOpen(false)}>
            {t("insurance.confirmLater")}
          </button>
        </form>
      </div>
    </div>
  );
}
