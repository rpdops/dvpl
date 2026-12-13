import type { ProjectImage } from "@/content/types";

/** Architectural image with a technical caption line. */
export function Figure({
  image,
  caption,
  ratio = "land",
  priority,
  className = "",
}: {
  image: Pick<ProjectImage, "src" | "alt"> & Partial<ProjectImage>;
  caption?: string;
  ratio?: "wide" | "land" | "tall";
  priority?: boolean;
  className?: string;
}) {
  return (
    <figure className={`figure ratio-${ratio} ${className}`}>
      <img src={image.src} alt={image.alt} loading={priority ? "eager" : "lazy"} decoding="async" />
      {(caption || image.credit) && (
        <figcaption>
          <span>{caption ?? image.alt}</span>
          <span>{image.note ?? (image.credit ? `Photo: ${image.credit}` : "")}</span>
        </figcaption>
      )}
    </figure>
  );
}
