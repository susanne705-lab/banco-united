import Link from "next/link";
import { getDictionary, getLocale } from "@/lib/i18n";

export default async function NotFound() {
  const locale = await getLocale();
  const d = getDictionary(locale);
  const title = { fr: "Page introuvable", en: "Page not found", es: "Página no encontrada", de: "Seite nicht gefunden" }[locale];
  const body = {
    fr: "La page demandée n’existe pas ou a été déplacée. Si vous cherchiez un document ou un dossier, retrouvez-le depuis votre espace.",
    en: "The page you requested does not exist or has moved. If you were looking for a document or a case, find it from your dashboard.",
    es: "La página solicitada no existe o se ha movido. Si buscaba un documento o un expediente, encuéntrelo en su espacio.",
    de: "Die angeforderte Seite existiert nicht oder wurde verschoben. Wenn Sie ein Dokument oder einen Vorgang gesucht haben, finden Sie ihn in Ihrem Bereich."
  }[locale];
  const home = { fr: "Retour à l’accueil", en: "Back to home", es: "Volver al inicio", de: "Zur Startseite" }[locale];
  const dash = { fr: "Mon espace", en: "My dashboard", es: "Mi espacio", de: "Mein Bereich" }[locale];
  void d;

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-lg flex-col items-center justify-center px-4 text-center">
      <p className="text-6xl font-semibold tracking-tight text-electric">404</p>
      <h1 className="mt-4 text-2xl font-semibold">{title}</h1>
      <p className="mt-3 text-sm text-slate-600">{body}</p>
      <div className="mt-6 flex gap-3">
        <Link href="/" className="btn-primary">
          {home}
        </Link>
        <Link href="/dashboard" className="btn-secondary">
          {dash}
        </Link>
      </div>
    </div>
  );
}
