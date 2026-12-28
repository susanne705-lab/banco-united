import fr from "@/messages/fr.json";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import de from "@/messages/de.json";

export const LOCALES = ["fr", "en", "es", "de"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";
export const LOCALE_COOKIE = "bu_lang";

export const LOCALE_LABELS: Record<Locale, string> = {
  fr: "Français",
  en: "English",
  es: "Español",
  de: "Deutsch"
};

export type Dictionary = typeof fr;
const DICTIONARIES: Record<Locale, Dictionary> = { fr, en, es, de } as Record<Locale, Dictionary>;

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (LOCALES as readonly string[]).includes(value);
}

/** Détection automatique à partir de l'en-tête Accept-Language. */
export function detectLocale(acceptLanguage: string | null | undefined): Locale | null {
  if (!acceptLanguage) return null;
  const parts = acceptLanguage
    .split(",")
    .map((p) => p.trim().split(";")[0].toLowerCase())
    .filter(Boolean);
  for (const p of parts) {
    const base = p.split("-")[0];
    if (isLocale(base)) return base;
  }
  return null;
}

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES[DEFAULT_LOCALE];
}

/** Accès aux chaînes par chemin pointé : tr(d, "nav.home"). */
export function tr(d: Dictionary, path: string): string {
  const val = path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, d);
  return typeof val === "string" ? val : path;
}

export function interpolate(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? `{${k}}`));
}
