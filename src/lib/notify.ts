import "server-only";
import { prisma } from "@/lib/db";
import { getDictionary, interpolate, type Locale } from "@/lib/i18n.shared";
import { tr } from "@/lib/i18n.shared";
import type { NotificationType } from "@prisma/client";

export async function notify(params: {
  userId?: string | null;
  audience?: "USER" | "ADMIN";
  type: NotificationType;
  title: string;
  body: string;
  link?: string | null;
  data?: Record<string, unknown>;
}) {
  return prisma.notification.create({
    data: {
      userId: params.userId ?? null,
      audience: params.audience ?? "USER",
      type: params.type,
      title: params.title,
      body: params.body,
      link: params.link ?? null,
      data: (params.data ?? {}) as object
    }
  });
}

/**
 * File d'envoi d'emails. En environnement de test (SMTP_HOST vide), l'email est
 * journalisé dans EmailOutbox avec le statut SENT et marqué "test".
 */
export async function queueEmail(params: {
  to: string;
  subject: string;
  body: string;
  template?: string;
  locale?: Locale;
}) {
  const isTest = !process.env.SMTP_HOST;
  const row = await prisma.emailOutbox.create({
    data: {
      to: params.to,
      subject: params.subject,
      body: params.body,
      template: params.template ?? null,
      locale: params.locale ?? "fr",
      status: isTest ? "SENT" : "QUEUED",
      sentAt: isTest ? new Date() : null
    }
  });
  if (isTest) {
    console.log(`[email:test] → ${params.to} | ${params.subject}`);
  }
  return row;
}

export async function sendTemplatedEmail(params: {
  to: string;
  locale: Locale;
  key: string;
  values?: Record<string, string | number>;
  template?: string;
}) {
  const d = getDictionary(params.locale);
  const subject = interpolate(tr(d, `emails.${params.key}Subject`), params.values ?? {});
  const body = interpolate(tr(d, `emails.${params.key}Body`), params.values ?? {});
  return queueEmail({ to: params.to, subject, body, template: params.key, locale: params.locale });
}
