"use client";

import { useEffect } from "react";

const COPY = {
  fr: { title: "Une erreur est survenue", body: "L’action n’a pas pu être terminée. Vos données n’ont pas été modifiées. Vous pouvez réessayer.", retry: "Réessayer", home: "Retour à l’accueil" },
  en: { title: "Something went wrong", body: "The action could not be completed. Your data was not changed. You can try again.", retry: "Try again", home: "Back to home" },
  es: { title: "Se ha producido un error", body: "No se pudo completar la acción. Sus datos no han sido modificados. Puede intentarlo de nuevo.", retry: "Reintentar", home: "Volver al inicio" },
  de: { title: "Ein Fehler ist aufgetreten", body: "Die Aktion konnte nicht abgeschlossen werden. Ihre Daten wurden nicht verändert. Sie können es erneut versuchen.", retry: "Erneut versuchen", home: "Zur Startseite" }
} as const;

function currentLocale(): keyof typeof COPY {
  if (typeof document === "undefined") return "fr";
  const m = document.cookie.match(/(?:^|;\s*)bu_lang=(fr|en|es|de)/);
  return (m?.[1] as keyof typeof COPY) ?? "fr";
}

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[banco-united] erreur d’interface", error.digest ?? error.message);
  }, [error]);
  const t = COPY[currentLocale()];

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-lg flex-col items-center justify-center px-4 text-center">
      <h1 className="text-2xl font-semibold">{t.title}</h1>
      <p className="mt-3 text-sm text-slate-600">{t.body}</p>
      <div className="mt-6 flex gap-3">
        <button type="button" onClick={reset} className="btn-primary">
          {t.retry}
        </button>
        <a href="/" className="btn-secondary">
          {t.home}
        </a>
      </div>
    </div>
  );
}
