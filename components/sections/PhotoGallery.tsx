"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

export interface GalleryPhoto {
  src: string;
  alt: string;
  title: string;
  city: string;
  href: string;
  /** e.g. "Illustrative render" */
  note?: string;
  /** "Education" */
  group: string;
}

const FIRST = 12; // pictures shown before "Show all"

/**
 * Project pictures by type of building. Pick a type, or open any picture to
 * see it large and step through the rest (buttons, arrow keys or a swipe;
 * Escape or a click outside closes). Uses the browser's own <dialog>, so
 * focus stays inside it and returns to the picture afterwards.
 */
export function PhotoGallery({ photos }: { photos: GalleryPhoto[] }) {
  const [group, setGroup] = useState("");
  const [all, setAll] = useState(false);
  const [at, setAt] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const swipe = useRef<number | null>(null);

  const groups = useMemo(() => {
    const n = new Map<string, number>();
    for (const p of photos) n.set(p.group, (n.get(p.group) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]);
  }, [photos]);
  const list = useMemo(() => (group ? photos.filter((p) => p.group === group) : photos), [photos, group]);
  const shown = all ? list : list.slice(0, FIRST);
  const open = at === null ? null : list[at];

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (at !== null && !d.open) d.showModal();
    if (at === null && d.open) d.close();
  }, [at]);

  const step = (by: number) => setAt((i) => (i === null ? i : (i + by + list.length) % list.length));
  const pick = (g: string) => {
    setGroup(g);
    setAll(false);
  };

  return (
    <div className="pics">
      <div className="pics__types" role="group" aria-label="Type of project">
        {[["", photos.length] as const, ...groups].map(([g, n]) => (
          <button key={g} type="button" aria-pressed={group === g} onClick={() => pick(g)}>
            {g || "All"} <span>{n}</span>
          </button>
        ))}
      </div>

      <ul className="pics__grid" key={group}>
        {shown.map((p, i) => (
          <li key={p.src + p.href}>
            <button type="button" onClick={() => setAt(i)} aria-label={`Enlarge: ${p.title}, ${p.city}`}>
              <img src={p.src} alt={p.alt} loading="lazy" decoding="async" />
              <span>
                <strong>{p.title}</strong> {p.city}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {shown.length < list.length && (
        <button type="button" className="btn mt-8" onClick={() => setAll(true)}>
          Show all {list.length}
        </button>
      )}

      <dialog
        ref={dialog}
        className="viewer"
        aria-label="Project picture"
        onClose={() => setAt(null)}
        onClick={(e) => e.target === e.currentTarget && setAt(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
        onPointerDown={(e) => (swipe.current = e.clientX)}
        onPointerUp={(e) => {
          const by = e.clientX - (swipe.current ?? e.clientX);
          swipe.current = null;
          if (e.pointerType !== "mouse" && Math.abs(by) > 50) step(by < 0 ? 1 : -1);
        }}
      >
        {open && (
          <>
            <div className="viewer__frame">
              {/* small originals are enlarged a little, not stretched to the screen */}
              <img key={open.src} src={open.src} alt={open.alt} onLoad={(e) => e.currentTarget.style.setProperty("--w", `${e.currentTarget.naturalWidth * 1.7}px`)} />
            </div>
            <div className="viewer__bar">
              <p aria-live="polite">
                <strong>{open.title}</strong> {open.city}
                {open.note && <span> · {open.note}</span>}
              </p>
              <Link className="arrow" href={open.href}>
                See the project
              </Link>
              <div className="viewer__steps">
                <span>
                  {at! + 1} of {list.length}
                </span>
                <button type="button" onClick={() => step(-1)} aria-label="Previous picture">
                  ←
                </button>
                <button type="button" onClick={() => step(1)} aria-label="Next picture">
                  →
                </button>
                <button type="button" onClick={() => setAt(null)}>
                  Close
                </button>
              </div>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
