import { PlayCircle, Check } from "lucide-react";

/**
 * Section « comprendre en quelques secondes » : une courte vidéo issue de
 * captures réelles de la plateforme, accompagnée de trois points clés.
 */
export default function ExplainerVideo({
  id = "decouvrir",
  eyebrow,
  title,
  desc,
  points,
  caption
}: {
  id?: string;
  eyebrow: string;
  title: string;
  desc: string;
  points: string[];
  caption: string;
}) {
  return (
    <section id={id} className="container-page py-10 lg:py-14">
      <div className="card overflow-hidden">
        <div className="grid lg:grid-cols-[1.3fr_1fr]">
          <div className="relative flex items-center justify-center bg-navy">
            <video
              className="hidden aspect-video w-full object-cover md:block"
              controls
              playsInline
              preload="none"
              poster="/media/poster-decouvrir.jpg"
              width={1280}
              height={720}
              aria-label={title}
            >
              <source src="/media/decouvrir-banco-united.mp4" type="video/mp4" />
              {title}
            </video>
            <video
              className="mx-auto block aspect-[9/16] w-full max-w-[420px] object-cover md:hidden"
              controls
              playsInline
              preload="none"
              poster="/media/poster-decouvrir-vertical.jpg"
              width={1080}
              height={1920}
              aria-label={title}
            >
              <source src="/media/decouvrir-banco-united-vertical.mp4" type="video/mp4" />
              {title}
            </video>
          </div>
          <div className="flex flex-col justify-center gap-4 p-7 lg:p-9">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-electric/20 bg-electric-50/70 px-3 py-1 text-[11px] font-semibold text-electric-700 dark:bg-electric/10 dark:text-electric-100">
              <PlayCircle size={13} /> {eyebrow}
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight">{title}</h2>
            <p className="text-sm muted leading-relaxed">{desc}</p>
            <ul className="mt-1 space-y-2 text-sm">
              {points.map((p) => (
                <li key={p} className="flex items-start gap-2">
                  <Check size={15} className="mt-0.5 shrink-0 text-electric" /> {p}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] muted">{caption}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
