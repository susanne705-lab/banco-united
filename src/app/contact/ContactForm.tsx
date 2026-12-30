"use client";

import { useActionState } from "react";
import { sendContactMessage, type ContactState } from "./actions";
import SubmitButton from "@/components/SubmitButton";
import { useT } from "@/components/LocaleProvider";

export default function ContactForm({ name, email }: { name: string; email: string }) {
  const t = useT();
  const [state, formAction] = useActionState<ContactState, FormData>(sendContactMessage, { ok: false });

  return (
    <form action={formAction} className="space-y-5">
      {state.ok ? (
        <div className="rounded-xl border border-emerald-300/50 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {t("landing.contactSent")}
        </div>
      ) : null}
      {state.error ? (
        <div className="rounded-xl border border-rose-300/60 bg-rose-50 px-4 py-3 text-sm text-rose-700">{t(state.error)}</div>
      ) : null}
      <div>
        <label className="mb-1.5 block text-xs font-semibold tracking-wide muted" htmlFor="contact-name">
          {t("landing.contactName")}
        </label>
        <input
          id="contact-name"
          name="name"
          defaultValue={name}
          readOnly
          className="input h-12 rounded-lg read-only:bg-soft read-only:text-muted"
        />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold tracking-wide muted" htmlFor="contact-email">
          {t("landing.contactEmail")}
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          defaultValue={email}
          readOnly
          className="input h-12 rounded-lg read-only:bg-soft read-only:text-muted"
        />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold tracking-wide muted" htmlFor="subject">
          {t("landing.contactSubject")}
        </label>
        <input id="subject" name="subject" required maxLength={140} className="input h-12 rounded-lg read-only:bg-soft read-only:text-muted" />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold tracking-wide muted" htmlFor="message">
          {t("landing.contactMessage")}
        </label>
        <textarea id="message" name="message" required rows={6} maxLength={4000} className="textarea rounded-lg" />
      </div>
      <SubmitButton pendingLabel={t("common.loading")} className="btn-primary w-full !rounded-lg py-3.5 uppercase tracking-wide">
        {t("landing.contactSend")}
      </SubmitButton>
    </form>
  );
}
