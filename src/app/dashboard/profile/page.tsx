import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { fmtDate } from "@/lib/utils";
import { PageTitle, Badge } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { updateProfileAction } from "@/app/dashboard/actions";

export default async function ProfilePage() {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);
  const profile = await prisma.userProfile.findUnique({ where: { userId: user.id } });
  const address = await prisma.userAddress.findFirst({ where: { userId: user.id, isPrimary: true } });

  return (
    <>
      <PageTitle title={tr(d, "dashboard.profile")} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="card p-6">
          <FormShell action={updateProfileAction} submitLabel={tr(d, "common.save")}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="firstName">{tr(d, "auth.firstName")}</label>
                <input id="firstName" name="firstName" defaultValue={user.firstName} required className="input" />
              </div>
              <div>
                <label className="label" htmlFor="lastName">{tr(d, "auth.lastName")}</label>
                <input id="lastName" name="lastName" defaultValue={user.lastName} required className="input" />
              </div>
              <div>
                <label className="label" htmlFor="phone">{tr(d, "auth.phone")}</label>
                <input id="phone" name="phone" defaultValue={user.phone ?? ""} className="input" />
              </div>
              <div>
                <label className="label" htmlFor="occupation">Profession</label>
                <input id="occupation" name="occupation" defaultValue={profile?.occupation ?? ""} className="input" />
              </div>
              <div>
                <label className="label" htmlFor="employer">Employeur</label>
                <input id="employer" name="employer" defaultValue={profile?.employer ?? ""} className="input" />
              </div>
              <div>
                <label className="label" htmlFor="annualIncome">Revenu annuel (€)</label>
                <input
                  id="annualIncome"
                  name="annualIncome"
                  type="number"
                  min={0}
                  step={1000}
                  defaultValue={profile?.annualIncomeCents ? profile.annualIncomeCents / 100 : ""}
                  className="input"
                />
              </div>
            </div>
            <p className="text-xs muted">{tr(d, "auth.email")} : {user.email}</p>
          </FormShell>
        </div>

        <aside className="space-y-4">
          <div className="card p-5 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-bold">{tr(d, "dashboard.kycLevel")}</span>
              <Badge tone={user.kycLevel >= 2 ? "green" : "amber"}>{user.kycLevel}/4</Badge>
            </div>
            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="muted">{tr(d, "auth.birthDate")}</dt>
                <dd>{user.birthDate ? fmtDate(user.birthDate, locale) : "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="muted">{tr(d, "auth.country")}</dt>
                <dd>{user.country}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="muted">{tr(d, "auth.address")}</dt>
                <dd className="text-right">{address ? `${address.street}, ${address.postalCode} ${address.city}` : "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="muted">{tr(d, "auth.email")}</dt>
                <dd className="text-right">{user.emailVerifiedAt ? tr(d, "status.VERIFIED") : tr(d, "status.PENDING")}</dd>
              </div>
            </dl>
          </div>
          <div className="card p-5 text-xs muted leading-relaxed">{tr(d, "landing.footerNote")}</div>
        </aside>
      </div>
    </>
  );
}
