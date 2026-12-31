import type { ReactNode } from "react";

/**
 * Héros de page publique — même langage visuel sur tout le site :
 * chip à point pulsé, grand titre, filet dégradé, halo masqué + grille de points.
 */
export default function PageHero({
  eyebrow,
  title,
  subtitle,
  children,
  center = false,
  size = "lg"
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
  center?: boolean;
  size?: "md" | "lg";
}) {
  const titleSize =
    size === "lg"
      ? "text-[2.1rem] sm:text-5xl lg:text-[3.15rem]"
      : "text-[1.95rem] sm:text-4xl lg:text-[2.6rem]";

  return (
    <section className="relative isolate overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[620px] hero-glow [mask-image:linear-gradient(to_bottom,black_30%,transparent)] [-webkit-mask-image:linear-gradient(to_bottom,black_30%,transparent)]" />
        <div className="glow-blob left-[-140px] top-[160px] h-64 w-64 bg-[#3563f5]/25" />
        <div className="glow-blob right-[-150px] top-[40px] h-72 w-72 bg-[#7c5cff]/25" />
        <div className="grid-lines absolute inset-0 opacity-[0.10] [mask-image:radial-gradient(circle_at_18%_12%,black,transparent_62%)] [-webkit-mask-image:radial-gradient(circle_at_18%_12%,black,transparent_62%)]" />
      </div>

      <div className="container-page relative pb-10 pt-10 sm:pb-14 sm:pt-14 lg:pb-16 lg:pt-16">
        <div className={center ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
          <span className="inline-flex items-center gap-2 rounded-full border border-default surface px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-electric shadow-[0_8px_24px_-16px_rgba(53,99,245,0.6)]">
            <span className="h-1.5 w-1.5 rounded-full bg-electric anim-pulse-dot" aria-hidden />
            {eyebrow}
          </span>
          <h1 className={"mt-4 font-extrabold leading-[1.05] tracking-tight " + titleSize}>{title}</h1>
          <span
            aria-hidden
            className={
              "mt-5 block h-[3px] w-14 rounded-full bg-gradient-to-r from-[#3563f5] via-[#5a5cf0] to-[#7c5cff] " +
              (center ? "mx-auto" : "")
            }
          />
          {subtitle ? (
            <p className="mt-5 text-[15px] muted leading-relaxed sm:text-base">{subtitle}</p>
          ) : null}
          {children ? (
            <div className={"mt-7 flex flex-wrap gap-3 " + (center ? "justify-center" : "")}>{children}</div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
