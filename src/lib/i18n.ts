import "server-only";
import { cookies, headers } from "next/headers";
import { detectLocale, isLocale, LOCALE_COOKIE, DEFAULT_LOCALE, type Locale } from "@/lib/i18n.shared";

export * from "@/lib/i18n.shared";

/** Locale courante (cookie → Accept-Language → défaut). */
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  const cookieLocale = store.get(LOCALE_COOKIE)?.value;
  if (isLocale(cookieLocale)) return cookieLocale;
  const h = await headers();
  return detectLocale(h.get("accept-language")) ?? DEFAULT_LOCALE;
}
