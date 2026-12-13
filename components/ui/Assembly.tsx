import Link from "next/link";

/**
 * Photo assembly: images placed on the 12-column grid at different spans and
 * vertical offsets, so a set of photographs reads as a composed page rather
 * than a row of equal blocks. On scroll each frame is wiped in by a brand-blue
 * block along a grid edge, in sequence, then the image settles and drifts
 * slightly inside its frame (ScrollFx: data-reveal="asm", data-parallax).
 */

export interface AsmItem {
  src: string;
  alt: string;
  /** caption: what and where; keep it to one line */
  caption?: string;
  note?: string;
  /** CSS grid-column on the 12-column grid, e.g. "1 / span 7" */
  col: string;
  /** width / height */
  ratio: number;
  /** push down by this many rem, for the stepped rhythm */
  offset?: number;
  /** edge the wipe travels from */
  from?: "left" | "right" | "top" | "bottom";
  /** whole figure links here */
  href?: string;
}

export function Assembly({ items, className = "" }: { items: AsmItem[]; className?: string }) {
  return (
    <div className={`asm ${className}`} data-reveal="asm">
      {items.map((it, i) => (
        <figure
          key={it.src + i}
          className="asm__item"
          data-from={it.from ?? (i % 2 ? "right" : "left")}
          style={{ gridColumn: it.col, marginTop: it.offset ? `${it.offset}rem` : undefined }}
        >
          <Wrap href={it.href}>
            <div className="asm__frame" style={{ aspectRatio: String(it.ratio) }} data-parallax>
              <img src={it.src} alt={it.alt} loading="lazy" decoding="async" />
            </div>
            {(it.caption || it.note) && (
              <figcaption>
                {it.caption}
                {it.note && <span> · {it.note}</span>}
              </figcaption>
            )}
          </Wrap>
        </figure>
      ))}
    </div>
  );
}

function Wrap({ href, children }: { href?: string; children: React.ReactNode }) {
  return href ? (
    <Link href={href} className="asm__link">
      {children}
    </Link>
  ) : (
    <>{children}</>
  );
}

/** A repeating five-step layout for any list of photographs. */
export const RHYTHM: Pick<AsmItem, "col" | "ratio" | "offset" | "from">[] = [
  { col: "1 / span 7", ratio: 3 / 2, from: "left" },
  { col: "9 / span 4", ratio: 4 / 5, offset: 6, from: "top" },
  { col: "2 / span 4", ratio: 1, from: "bottom" },
  { col: "7 / span 6", ratio: 16 / 9, offset: 4, from: "right" },
  { col: "4 / span 5", ratio: 4 / 3, from: "left" },
];
