import { requireUser } from "@/lib/auth";
import { getDictionary, getLocale, tr, LOCALES, LOCALE_LABELS } from "@/lib/i18n";
import { PageTitle } from "@/components/ui";
import FormShell from "@/components/FormShell";
import { requestAccountDeletionAction, updateLocaleThemeAction } from "@/app/dashboard/actions";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ThemeToggle from "@/components/ThemeToggle";

export default async function SettingsPage() {
  const user = await requireUser();
  const locale = await getLocale();
  const d = getDictionary(locale);

  return (
    <>
      <PageTitle title={tr(d, "dashboard.settings")} />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="text-sm font-bold">{tr(d, "dashboard.language")}</h2>
          <p className="mt-1 text-xs muted">{tr(d, "landing.adv4Desc")}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
          <div className="mt-5">
            <FormShell action={updateLocaleThemeAction} submitLabel={tr(d, "common.save")} submitClassName="btn-secondary btn-sm">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="locale">{tr(d, "dashboard.language")}</label>
                  <select id="locale" name="locale" defaultValue={user.locale} className="select">
                    {LOCALES.map((l) => (
                      <option key={l} value={l}>{LOCALE_LABELS[l]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="theme">{tr(d, "dashboard.theme")}</label>
                  <select id="theme" name="theme" defaultValue={user.theme} className="select">
                    <option value="light">{tr(d, "dashboard.themeLight")}</option>
                    <option value="dark">{tr(d, "dashboard.themeDark")}</option>
                    <option value="system">{tr(d, "dashboard.themeSystem")}</option>
                  </select>
                </div>
              </div>
            </FormShell>
          </div>
        </div>

        <div className="card p-6 text-sm">
          <h2 className="font-bold">{tr(d, "dashboard.privacyTitle")}</h2>
          <p className="mt-1 text-xs muted">{tr(d, "dashboard.privacyDesc")}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <a href="/api/me/export" className="btn-secondary btn-sm" download>
              {tr(d, "dashboard.privacyExport")}
            </a>
          </div>
          <p className="mt-4 text-xs muted">{tr(d, "dashboard.privacyKept")}</p>
          <div className="mt-5 border-t border-slate-200 pt-4 dark:border-white/10">
            <FormShell action={requestAccountDeletionAction} submitLabel={tr(d, "dashboard.privacyDelete")} submitClassName="btn-danger btn-sm" confirm={{ title: tr(d, "confirm.deleteAccount.title"), body: tr(d, "confirm.deleteAccount.body"), danger: true }}>
              <p className="text-xs text-rose-600">{tr(d, "dashboard.privacyDeleteConfirm")}</p>
            </FormShell>
          </div>
        </div>
      </div>
    </>
  );
}
