import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fmtDateTime } from "@/lib/utils";
import { Alert, Badge, PageTitle, StatusBadge } from "@/components/ui";

export default async function AdminClientDetail({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  if (!can(admin, "clients.view")) return <Alert kind="error">{tr(d, "admin.noAccess")}</Alert>;
  const { id } = await params;

  const client = await prisma.user.findUnique({
    where: { id },
    include: {
      profile: true,
      addresses: true,
      kycVerifications: { orderBy: { createdAt: "desc" } },
      loanApplications: { orderBy: { createdAt: "desc" } },
      cards: true,
      paymentMethods: true,
      documents: { orderBy: { createdAt: "desc" }, take: 10 },
      accounts: true,
      notifications: { orderBy: { createdAt: "desc" }, take: 10 }
    }
  });
  if (!client) notFound();

  return (
    <>
      <PageTitle
        title={`${(client as { firstName: string }).firstName} ${(client as { lastName: string }).lastName}`}
        subtitle={(client as { email: string }).email}
        actions={<Link href="/admin/clients" className="btn-secondary btn-sm">{tr(d, "common.back")}</Link>}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <div className="card overflow-hidden">
            <div className="border-b border-default px-5 py-4 text-sm font-bold">{tr(d, "admin.loans")}</div>
            <div className="table-wrap border-0">
              <table className="table">
                <thead>
                  <tr>
                    <th>{tr(d, "dashboard.loanReference")}</th>
                    <th className="text-right">{tr(d, "dashboard.loanAmount")}</th>
                    <th>{tr(d, "common.status")}</th>
                    <th>{tr(d, "common.date")}</th>
                  </tr>
                </thead>
                <tbody>
                  {(client as unknown as { loanApplications: { id: string; reference: string; amountCents: number; status: string; createdAt: Date }[] }).loanApplications.map((l) => (
                    <tr key={l.id}>
                      <td><Link href={`/admin/loans/${l.id}`} className="link">{l.reference}</Link></td>
                      <td className="text-right tabular-nums">{formatMoney(l.amountCents, locale)}</td>
                      <td><StatusBadge status={l.status} dict={d} /></td>
                      <td className="muted">{fmtDateTime(l.createdAt, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="border-b border-default px-5 py-4 text-sm font-bold">{tr(d, "admin.documents")}</div>
            <ul className="divide-y" style={{ borderColor: "var(--border)" }}>
              {(client as unknown as { documents: { id: string; title: string; type: string; status: string; createdAt: Date }[] }).documents.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-2 px-5 py-3 text-sm">
                  <span>{doc.title} <span className="text-xs muted">· {doc.type}</span></span>
                  <span className="flex items-center gap-2">
                    <StatusBadge status={doc.status} dict={d} />
                    <a href={`/api/documents/${doc.id}`} target="_blank" rel="noreferrer" className="link text-xs">{tr(d, "common.view")}</a>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card p-5 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-bold">{tr(d, "dashboard.kycLevel")}</span>
              <Badge tone={(client as unknown as { kycLevel: number }).kycLevel >= 2 ? "green" : "amber"}>
                {(client as unknown as { kycLevel: number }).kycLevel}/4
              </Badge>
            </div>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-2"><dt className="muted">{tr(d, "auth.phone")}</dt><dd>{(client as unknown as { phone?: string }).phone ?? "—"}</dd></div>
              <div className="flex justify-between gap-2"><dt className="muted">{tr(d, "auth.country")}</dt><dd>{(client as unknown as { country: string }).country}</dd></div>
              <div className="flex justify-between gap-2"><dt className="muted">{tr(d, "dashboard.availableBalance")}</dt><dd>{formatMoney((client as unknown as { accounts: { balanceCents: number }[] }).accounts.reduce((s, a) => s + a.balanceCents, 0), locale)}</dd></div>
            </dl>
          </div>
          <div className="card p-5">
            <div className="text-sm font-bold">{tr(d, "admin.kyc")}</div>
            <ul className="mt-3 space-y-2 text-xs">
              {(client as unknown as { kycVerifications: { id: string; type: string; status: string }[] }).kycVerifications.slice(0, 6).map((k) => (
                <li key={k.id} className="flex items-center justify-between gap-2">
                  <span>{k.type}</span>
                  <StatusBadge status={k.status} dict={d} />
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
