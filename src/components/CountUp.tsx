"use client";

import { useEffect, useRef, useState } from "react";

const LOCALE_TAGS: Record<string, string> = { fr: "fr-FR", en: "en-GB", es: "es-ES", de: "de-DE" };

/** Montant formaté dont la valeur s'anime lorsqu'elle change (valeur finale toujours exacte). */
export default function CountUp({
  valueCents,
  locale,
  className
}: {
  valueCents: number;
  locale: string;
  className?: string;
}) {
  const [display, setDisplay] = useState(valueCents);
  const previous = useRef(valueCents);
  const tag = LOCALE_TAGS[locale] ?? "fr-FR";
  const fmt = (cents: number) =>
    new Intl.NumberFormat(tag, { style: "currency", currency: "EUR" }).format(cents / 100);

  useEffect(() => {
    const from = previous.current;
    const to = valueCents;
    if (from === to) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      previous.current = to;
      setDisplay(to);
      return;
    }
    const start = performance.now();
    const duration = 420;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
      else previous.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [valueCents]);

  return (
    <span className={className} aria-live="off">
      {fmt(display)}
    </span>
  );
}
