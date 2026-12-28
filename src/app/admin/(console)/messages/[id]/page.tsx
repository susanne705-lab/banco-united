import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { fmtDateTime } from "@/lib/utils";
import { PageTitle, StatusBadge } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { adminReplyAction } from "@/app/admin/actions";

export default async function AdminConversation({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  const { id } = await params;

  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: { user: true, loan: true, messages: { orderBy: { createdAt: "asc" } } }
  });
  if (!conversation) notFound();

  const canReply = can(admin, "messages.reply");

  return (
    <>
      <PageTitle
        title={conversation.subject}
        subtitle={`${conversation.user.firstName} ${conversation.user.lastName} · ${conversation.user.email}`}
        actions={<Link href="/admin/messages" className="btn-secondary btn-sm"><ArrowLeft size={14} /> {tr(d, "common.back")}</Link>}
      />

      <div className="card flex h-[560px] flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-default px-5 py-3 text-xs muted">
          <span>{conversation.reference}{conversation.loan ? " · " + conversation.loan.reference : ""}</span>
          <StatusBadge status={conversation.status} dict={d} />
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {conversation.messages.map((m) => {
            const fromAdmin = m.senderType === "ADMIN";
            return (
              <div key={m.id} className={`flex ${fromAdmin ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${fromAdmin ? "bg-electric text-white" : "card-soft"}`}>
                  <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>
                  <span className={`mt-1 block text-[10px] ${fromAdmin ? "text-white/70" : "muted"}`}>
                    {fromAdmin ? "BANCO UNITED" : `${conversation.user.firstName}`} · {fmtDateTime(m.createdAt, locale)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        {canReply ? (
          <div className="border-t border-default p-4">
            <FormShell action={adminReplyAction} submitLabel={tr(d, "dashboard.send")} submitClassName="btn-primary">
              <input type="hidden" name="conversationId" value={conversation.id} />
              <textarea name="body" rows={2} required placeholder={tr(d, "dashboard.messagePlaceholder")} className="textarea" />
            </FormShell>
          </div>
        ) : null}
      </div>
    </>
  );
}
