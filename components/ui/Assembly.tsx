import Link from "next/link";
import type { CSSProperties } from "react";

/**
 * Photo set: photographs on an even grid, every frame the same shape and
 * every row top-aligned, so a visitor scans them like a contact sheet rather
 * than hunting for them. Each frame is wiped in once by a quick brand-blue
 * block (ScrollFx: data-reveal="asm"); on a hard scroll it simply appears.
 */

export interface AsmItem {
  src: string;
  alt: string;
  /** caption: what and where; keep it to one line */
  caption?: string;
  note?: string;
  /** whole figure links here */
  href?: string;
}

type Props = {
  items: AsmItem[];
  /** photos per row on a desktop; defaults to the count, at most 3 */
  cols?: number;
  /** width / height of every frame */
  ratio?: number;
  className?: string;
};

export function Assembly({ items, cols, ratio = 3 / 2, className = "" }: Props) {
  const n = cols ?? Math.min(items.length, 3);
  return (
    <div className={`asm ${className}`} data-reveal="asm" style={{ "--n": n, "--ratio": String(ratio) } as CSSProperties}>
      {items.map((it, i) => (
        <figure key={it.src + i} className="asm__item">
          <Wrap href={it.href}>
            <div className="asm__frame" data-parallax>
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
