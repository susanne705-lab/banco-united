import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { fmtDateTime } from "@/lib/utils";
import { EmptyState, PageTitle, StatusBadge } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { createTicketAction, startConversationAction } from "@/app/dashboard/actions";

export default async function MessagesPage() {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);

  const [conversations, tickets] = await Promise.all([
    prisma.conversation.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      include: { messages: { orderBy: { createdAt: "desc" }, take: 1 }, loan: true, _count: { select: { messages: true } } }
    }),
    prisma.ticket.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 10 })
  ]);

  return (
    <>
      <PageTitle title={tr(d, "dashboard.messages")} subtitle={tr(d, "landing.sol3Desc")} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          {conversations.length === 0 ? (
            <EmptyState title={tr(d, "dashboard.noMessages")} />
          ) : (
            <ul className="space-y-3">
              {conversations.map((c) => (
                <li key={c.id}>
                  <Link href={`/dashboard/messages/${c.id}`} className="card block p-4 transition-colors hover:border-electric/40">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold">{c.subject}</span>
                      <StatusBadge status={c.status} dict={d} />
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs muted">{c.messages[0]?.body ?? ""}</p>
                    <div className="mt-2 flex items-center gap-3 text-[11px] muted">
                      <span>{c.reference}</span>
                      <span>{c._count.messages} message(s)</span>
                      {c.loan ? <span>{c.loan.reference}</span> : null}
                      <span>{fmtDateTime(c.updatedAt, locale)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="text-sm font-bold">{tr(d, "dashboard.newMessage")}</h2>
            <div className="mt-3">
              <FormShell action={startConversationAction} submitLabel={tr(d, "dashboard.send")}>
                <div>
                  <label className="label" htmlFor="subject">{tr(d, "landing.contactSubject")}</label>
                  <input id="subject" name="subject" required maxLength={140} className="input" />
                </div>
                <div>
                  <label className="label" htmlFor="body">{tr(d, "landing.contactMessage")}</label>
                  <textarea id="body" name="body" rows={4} required maxLength={4000} className="textarea" />
                </div>
              </FormShell>
            </div>
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-bold">Support</h2>
            <div className="mt-3">
              <FormShell action={createTicketAction} submitLabel={tr(d, "common.submit")}>
                <div>
                  <label className="label" htmlFor="ticketSubject">Sujet</label>
                  <input id="ticketSubject" name="subject" required maxLength={140} className="input" />
                </div>
                <div>
                  <label className="label" htmlFor="category">Catégorie</label>
                  <select id="category" name="category" className="select" defaultValue="GENERAL">
                    <option value="GENERAL">Général</option>
                    <option value="LOAN">Prêt</option>
                    <option value="CARD">Carte</option>
                    <option value="PAYMENT">Paiement</option>
                    <option value="KYC">Vérification</option>
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="ticketMessage">Description</label>
                  <textarea id="ticketMessage" name="message" rows={3} required className="textarea" />
                </div>
              </FormShell>
            </div>
            {tickets.length > 0 ? (
              <ul className="mt-4 space-y-2 text-xs">
                {tickets.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-2">
                    <span>{t.reference} · {t.subject}</span>
                    <StatusBadge status={t.status} dict={d} />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </aside>
      </div>
    </>
  );
}
