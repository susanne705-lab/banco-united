import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser, getCurrentSessionToken, sha256 } from "@/lib/auth";
import { getDictionary, getLocale, tr } from "@/lib/i18n";
import { fmtDateTime } from "@/lib/utils";
import { PageTitle, Badge } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { changePasswordAction, revokeSessionAction } from "@/app/dashboard/actions";
import { startTwoFactorAction, confirmTwoFactorAction, disableTwoFactorAction } from "@/app/auth-actions";

export default async function SecurityPage() {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);
  const token = await getCurrentSessionToken();
  const currentHash = token ? sha256(token) : null;

  const sessions = await prisma.session.findMany({
    where: { userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { lastSeenAt: "desc" },
    take: 20
  });

  return (
    <>
      <PageTitle title={tr(d, "dashboard.security")} subtitle={tr(d, "landing.securityDesc")} />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Mot de passe */}
        <div className="card p-6">
          <h2 className="text-sm font-bold">{tr(d, "dashboard.changePassword")}</h2>
          <div className="mt-4">
            <FormShell action={changePasswordAction} submitLabel={tr(d, "common.save")}>
              <div>
                <label className="label" htmlFor="currentPassword">{tr(d, "dashboard.currentPassword")}</label>
                <input id="currentPassword" name="currentPassword" type="password" required className="input" autoComplete="current-password" />
              </div>
              <div>
                <label className="label" htmlFor="newPassword">{tr(d, "auth.newPassword")}</label>
                <input id="newPassword" name="newPassword" type="password" required minLength={8} className="input" autoComplete="new-password" />
              </div>
            </FormShell>
          </div>
        </div>

        {/* 2FA */}
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">{tr(d, "auth.twoFactorTitle")}</h2>
            <Badge tone={user.twoFactorEnabled ? "green" : "amber"}>
              {user.twoFactorEnabled ? "ACTIVE" : "OFF"}
            </Badge>
          </div>
          <p className="mt-1 text-xs muted">{tr(d, "auth.twoFactorDesc")}</p>

          {user.twoFactorEnabled ? (
            <div className="mt-4">
              <FormShell action={disableTwoFactorAction} submitLabel={tr(d, "auth.twoFactorDisable")} submitClassName="btn-danger btn-sm" confirm={{ title: tr(d, "confirm.disable2fa.title"), body: tr(d, "confirm.disable2fa.body"), danger: true }}>
                <div>
                  <label className="label" htmlFor="password">{tr(d, "auth.password")}</label>
                  <input id="password" name="password" type="password" required className="input" />
                </div>
              </FormShell>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <FormShell action={startTwoFactorAction} submitLabel={tr(d, "auth.twoFactorEnable")} submitClassName="btn-secondary btn-sm w-full">
                <p className="text-xs muted">{tr(d, "auth.twoFactorSetup")}</p>
              </FormShell>
              {user.twoFactorPending ? (
                <FormShell action={confirmTwoFactorAction} submitLabel={tr(d, "auth.verify")} submitClassName="btn-primary btn-sm w-full">
                  <div>
                    <label className="label" htmlFor="code">{tr(d, "auth.code")}</label>
                    <input id="code" name="code" inputMode="numeric" maxLength={6} required className="input tracking-[0.3em] text-center" />
                  </div>
                </FormShell>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* Sessions */}
      <div className="card mt-6 overflow-hidden">
        <div className="border-b border-default px-5 py-4 text-sm font-bold">{tr(d, "dashboard.sessions")}</div>
        <div className="table-wrap border-0">
          <table className="table">
            <thead>
              <tr>
                <th>Appareil</th>
                <th>IP</th>
                <th>Dernière activité</th>
                <th>Expiration</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td className="text-xs">{(s.userAgent ?? "—").slice(0, 48)}</td>
                  <td className="text-xs muted">{s.ip ?? "—"}</td>
                  <td className="text-xs muted">{fmtDateTime(s.lastSeenAt, locale)}</td>
                  <td className="text-xs muted">{fmtDateTime(s.expiresAt, locale)}</td>
                  <td className="text-right">
                    {s.tokenHash === currentHash ? (
                      <Badge tone="blue">{tr(d, "status.ACTIVE")}</Badge>
                    ) : (
                      <div className="inline-block">
                        <FormShell action={revokeSessionAction} submitLabel={tr(d, "dashboard.revoke")} submitClassName="btn-secondary btn-sm" confirm={{ title: tr(d, "confirm.revokeSession.title"), body: tr(d, "confirm.revokeSession.body"), danger: true }}>
                          <input type="hidden" name="sessionId" value={s.id} />
                        </FormShell>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/verify-email" className="btn-secondary btn-sm">{tr(d, "auth.verifyEmailTitle")}</Link>
        <Link href="/verify-phone" className="btn-secondary btn-sm">{tr(d, "auth.phoneTitle")}</Link>
        <Link href="/dashboard/documents" className="btn-secondary btn-sm">{tr(d, "dashboard.kycTitle")}</Link>
      </div>
    </>
  );
}
