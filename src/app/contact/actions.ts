"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { reference } from "@/lib/utils";
import { audit } from "@/lib/audit";

export type ContactState = { ok: boolean; error?: string };

export async function sendContactMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "landing.contactLoginFirst" };

  const subject = String(formData.get("subject") ?? "").trim().slice(0, 140);
  const message = String(formData.get("message") ?? "").trim().slice(0, 4000);
  if (!subject || !message) return { ok: false, error: "errors.required" };

  const conversation = await prisma.conversation.create({
    data: {
      reference: reference("CV"),
      userId: user.id,
      subject,
      status: "OPEN",
      messages: {
        create: { senderType: "USER", senderUserId: user.id, body: message }
      }
    }
  });

  await notify({
    audience: "ADMIN",
    type: "MESSAGE",
    title: "Nouveau message client",
    body: `${user.firstName} ${user.lastName} — ${subject}`,
    link: `/admin/messages/${conversation.id}`
  });
  await notify({
    userId: user.id,
    type: "MESSAGE",
    title: "Message envoyé",
    body: `Votre message « ${subject} » a été transmis à nos équipes.`,
    link: `/dashboard/messages/${conversation.id}`
  });
  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "contact.message_sent", entityType: "Conversation", entityId: conversation.id });

  return { ok: true };
}
