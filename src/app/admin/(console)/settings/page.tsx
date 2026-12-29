import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { getLoanSettings } from "@/lib/loans";
import { Alert, PageTitle } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { settingsAction } from "@/app/admin/actions";
import { Lock } from "lucide-react";

export default async function AdminSettings() {
  const admin = await requireAdmin();
  const locale = await getLocale();
  const d = getDictionary(locale);
  if (!can(admin, "settings.manage")) return <Alert kind="error">{tr(d, "admin.noAccess")}</Alert>;

  const [settings, fees] = await Promise.all([getLoanSettings(), prisma.feeDefinition.findMany({ orderBy: { key: "asc" } })]);

  return (
    <>
      <PageTitle title={tr(d, "admin.settings")} subtitle={`${tr(d, "admin.rateSettings")} · ${(settings.annualRateBps / 100).toFixed(2)} %`} />

      <div className="card max-w-3xl p-6">
        <FormShell action={settingsAction} submitLabel={tr(d, "admin.saveSettings")}>
          <div>
            <div className="label">{tr(d, "admin.rateSettings")}</div>
            <div className="input flex cursor-not-allowed items-center justify-between bg-soft font-semibold" aria-readonly="true">
              <span>{(settings.annualRateBps / 100).toFixed(2)} %</span>
              <Lock size={14} className="muted" aria-hidden="true" />
            </div>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs muted">
              <Lock size={12} aria-hidden="true" /> {tr(d, "admin.rateFixed")}
            </p>
          </div>

          <div className="mt-4">
            <div className="label">{tr(d, "admin.feeSettings")}</div>
            <div className="space-y-3">
              {fees.map((f) => (
                <div key={f.id} className={`grid gap-3 ${f.key === "APPLICATION_FEE" ? "sm:grid-cols-[1fr_130px_130px]" : "sm:grid-cols-[1fr_160px]"}`}>
                  <div>
                    <label className="label" htmlFor={`fee_${f.key}`}>{f.label}</label>
                    <p className="text-[11px] muted">{f.description}</p>
                  </div>
                  <div>
                    {f.key === "APPLICATION_FEE" ? <span className="text-[11px] muted">{tr(d, "admin.feeAmount")}</span> : null}
                    <input
                      id={`fee_${f.key}`}
                      name={`fee_${f.key}`}
                      type="number"
                      min={0}
                      step={1}
                      defaultValue={f.amountCents / 100}
                      className="input"
                    />
                  </div>
                  {f.key === "APPLICATION_FEE" ? (
                    <div>
                      <span className="text-[11px] muted">{tr(d, "admin.feePercent")}</span>
                      <input
                        id={`feePct_${f.key}`}
                        name={`feePct_${f.key}`}
                        type="number"
                        min={0}
                        max={50}
                        step={0.1}
                        defaultValue={(f.percentageBps / 100).toFixed(2).replace(/\.00$/, "")}
                        className="input"
                      />
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </FormShell>
      </div>
    </>
  );
}
