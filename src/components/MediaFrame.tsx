import Image from "next/image";

/**
 * Cadre visuel de marque : image arrondie + carré dégradé décalé derrière.
 * Même geste que la page contact, pour toutes les captures du site.
 */
export default function MediaFrame({
  src,
  alt,
  width,
  height,
  sizes,
  priority = false,
  caption,
  className = "",
  square = "h-[78%] w-[70%]"
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes?: string;
  priority?: boolean;
  caption?: string;
  className?: string;
  square?: string;
}) {
  return (
    <figure className={"relative " + className}>
      <div
        aria-hidden
        className={"absolute right-0 top-0 rounded-[22px] brand-gradient opacity-95 shadow-[0_26px_60px_-30px_rgba(53,99,245,0.65)] " + square}
      />
      <div className="relative mr-[9%] mt-[8%] overflow-hidden rounded-[22px] border border-default surface shadow-soft">
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes={sizes}
          priority={priority}
          className="h-auto w-full"
        />
      </div>
      {caption ? <figcaption className="mr-[9%] mt-3 text-center text-xs muted">{caption}</figcaption> : null}
    </figure>
  );
}
