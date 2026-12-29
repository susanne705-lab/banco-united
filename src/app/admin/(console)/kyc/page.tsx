import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { fmtDateTime } from "@/lib/utils";
import { Alert, PageTitle, StatusBadge, EmptyState } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { kycDecisionAction } from "@/app/admin/actions";

export default async function AdminKyc() {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  if (!can(admin, "kyc.view")) return <Alert kind="error">{tr(d, "admin.noAccess")}</Alert>;

  const items = await prisma.kycVerification.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
    include: { user: true }
  });
  const canReview = can(admin, "kyc.review");

  return (
    <>
      <PageTitle title={tr(d, "admin.kyc")} subtitle={`${items.filter((i) => i.status === "PENDING").length} ${tr(d, "status.PENDING").toLowerCase()}`} />
      {items.length === 0 ? (
        <EmptyState title={tr(d, "common.empty")} />
      ) : (
        <div className="space-y-3">
          {items.map((k) => (
            <div key={k.id} className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold">{k.user.firstName} {k.user.lastName} · {k.type}</div>
                  <div className="mt-0.5 text-xs muted">
                    {k.user.email} · {k.providerRef ?? "—"} · {fmtDateTime(k.createdAt, locale)}
                  </div>
                </div>
                <StatusBadge status={k.status} dict={d} />
              </div>
              {canReview && k.status !== "APPROVED" ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <FormShell action={kycDecisionAction} submitLabel={tr(d, "admin.approveKyc")} submitClassName="btn-primary btn-sm w-full" confirm={{ title: tr(d, "confirm.approveKyc.title"), body: tr(d, "confirm.approveKyc.body"), danger: false }}>
                    <input type="hidden" name="kycId" value={k.id} />
                    <input type="hidden" name="decision" value="APPROVED" />
                    <input name="note" placeholder={tr(d, "admin.reviewNote")} className="input" />
                  </FormShell>
                  <FormShell action={kycDecisionAction} submitLabel={tr(d, "admin.rejectKyc")} submitClassName="btn-danger btn-sm w-full" confirm={{ title: tr(d, "confirm.rejectKyc.title"), body: tr(d, "confirm.rejectKyc.body"), danger: true }}>
                    <input type="hidden" name="kycId" value={k.id} />
                    <input type="hidden" name="decision" value="REJECTED" />
                    <input name="note" placeholder={tr(d, "admin.reviewNote")} className="input" />
                  </FormShell>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
