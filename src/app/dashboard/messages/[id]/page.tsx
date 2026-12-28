import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { fmtDateTime } from "@/lib/utils";
import { PageTitle, StatusBadge } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { sendMessageAction } from "@/app/dashboard/actions";

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);
  const { id } = await params;

  const conversation = await prisma.conversation.findFirst({
    where: { id, userId: user.id },
    include: { messages: { orderBy: { createdAt: "asc" } }, loan: true }
  });
  if (!conversation) notFound();

  await prisma.message.updateMany({
    where: { conversationId: id, senderType: "ADMIN", readAt: null },
    data: { readAt: new Date() }
  });

  return (
    <>
      <PageTitle
        title={conversation.subject}
        subtitle={`${conversation.reference}${conversation.loan ? " · " + conversation.loan.reference : ""}`}
        actions={
          <Link href="/dashboard/messages" className="btn-secondary btn-sm">
            <ArrowLeft size={14} /> {tr(d, "common.back")}
          </Link>
        }
      />

      <div className="card flex h-[520px] flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-default px-5 py-3">
          <span className="text-xs muted">{conversation.reference}</span>
          <StatusBadge status={conversation.status} dict={d} />
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {conversation.messages.map((m) => {
            const mine = m.senderType === "USER";
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${mine ? "bg-electric text-white" : "card-soft"}`}>
                  <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>
                  <span className={`mt-1 block text-[10px] ${mine ? "text-white/70" : "muted"}`}>
                    {mine ? tr(d, "dashboard.profile") : "BANCO UNITED"} · {fmtDateTime(m.createdAt, locale)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        <div className="border-t border-default p-4">
          <FormShell action={sendMessageAction} submitLabel={tr(d, "dashboard.send")} submitClassName="btn-primary">
            <input type="hidden" name="conversationId" value={conversation.id} />
            <textarea name="body" rows={2} required placeholder={tr(d, "dashboard.messagePlaceholder")} className="textarea" />
          </FormShell>
        </div>
      </div>
    </>
  );
}
