"use client";

import { useActionState } from "react";
import { sendContactMessage, type ContactState } from "./actions";
import SubmitButton from "@/components/SubmitButton";
import { useT } from "@/components/LocaleProvider";

export default function ContactForm() {
  const t = useT();
  const [state, formAction] = useActionState<ContactState, FormData>(sendContactMessage, { ok: false });

  return (
    <form action={formAction} className="card space-y-4 p-6">
      {state.ok ? (
        <div className="rounded-xl border border-emerald-300/50 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {t("landing.contactSent")}
        </div>
      ) : null}
      {state.error ? (
        <div className="rounded-xl border border-rose-300/60 bg-rose-50 px-4 py-3 text-sm text-rose-700">{t(state.error)}</div>
      ) : null}
      <div>
        <label className="label" htmlFor="subject">{t("landing.contactSubject")}</label>
        <input id="subject" name="subject" required maxLength={140} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="message">{t("landing.contactMessage")}</label>
        <textarea id="message" name="message" required rows={6} maxLength={4000} className="textarea" />
      </div>
      <SubmitButton pendingLabel={t("common.loading")}>{t("landing.contactSend")}</SubmitButton>
    </form>
  );
}
