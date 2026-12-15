"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Page transitions: a DVPL-blue curtain.
 *
 * An internal link to another page is caught in the capture phase, before
 * Next's Link handler. The curtain rises over the page (the old content fades
 * and lifts), the route changes underneath with the scroll reset out of
 * sight, then the curtain lifts off the top and the new page fades up. ScrollFx
 * waits for the `dvpl:revealed` event, so headlines wipe in after the lift,
 * not hidden under the curtain.
 *
 * Not intercepted: same-page links (hash links glide via CSS smooth scroll;
 * ?status= filters stay instant), new-tab/modified clicks, downloads, other
 * origins. Back/forward get a short fade instead of the curtain. Under
 * prefers-reduced-motion nothing is intercepted.
 */

const RISE = 450; // ms, curtain up over the page
const LIFT = 600; // ms, curtain off the top
const FILE = /\.(pdf|zip|docx?|xlsx?|pptx?|jpe?g|png|webp|svg)$/i;

type Phase = "idle" | "leaving" | "waiting" | "entering";

export function PageTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const curtain = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLParagraphElement>(null);
  const phase = useRef<Phase>("idle");
  const target = useRef<URL | null>(null);
  const timers = useRef<number[]>([]);
  const first = useRef(true);

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const root = () => document.documentElement;

  // phase in: lift the curtain, fade the new page up, then hand over to ScrollFx
  const reveal = () => {
    const el = curtain.current;
    if (!el) return;
    phase.current = "entering";
    root().classList.remove("is-leaving");
    root().classList.add("is-entering");
    el.dataset.state = "out";
    // the page's fade-up (150 ms delay + 700 ms) outlasts the curtain
    later(() => root().classList.remove("is-entering"), 900);
    later(() => {
      el.dataset.state = "";
      phase.current = "idle";
      target.current = null;
      window.dispatchEvent(new Event("dvpl:revealed"));
      document.getElementById("main")?.focus({ preventScroll: true });
    }, LIFT);
  };

  // click capture
  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || FILE.test(url.pathname)) return;
      if (url.pathname === location.pathname) {
        // same page: hash or filter, left to Next. It ignores a hash that is
        // already in the address bar, so go back to that section ourselves.
        if (url.hash && url.hash === location.hash && url.search === location.search) document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView();
        return;
      }
      if (calm) return;
      e.preventDefault();
      e.stopPropagation();
      if (phase.current !== "idle") return; // already on the way somewhere

      target.current = url;
      phase.current = "leaving";
      if (label.current) label.current.textContent = (a.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
      root().classList.add("is-leaving");
      if (curtain.current) curtain.current.dataset.state = "in";

      later(() => {
        phase.current = "waiting";
        router.push(url.pathname + url.search + url.hash, { scroll: false });
        // safety net: if the route never changes, go the plain way
        later(() => {
          if (phase.current === "waiting") {
            reveal();
            location.assign(url.href);
          }
        }, 5000);
      }, RISE);
    };

    window.addEventListener("click", onClick, true);
    const ts = timers.current;
    return () => {
      window.removeEventListener("click", onClick, true);
      ts.forEach(clearTimeout);
    };
    // router is stable for the app's lifetime
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // route changed
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (phase.current === "waiting" || phase.current === "leaving") {
      // under the curtain: jump to the top (or the linked section) out of sight
      const hash = target.current?.hash;
      const dest = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
      if (dest) dest.scrollIntoView({ behavior: "instant", block: "start" });
      else window.scrollTo({ top: 0, behavior: "instant" });
      requestAnimationFrame(() => requestAnimationFrame(reveal));
      return;
    }
    // back / forward: no curtain, a short fade-up so it stays snappy
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = root();
    r.classList.remove("is-back");
    void r.offsetWidth; // restart the animation
    r.classList.add("is-back");
    later(() => r.classList.remove("is-back"), 400);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <div ref={curtain} className="curtain" aria-hidden="true">
      <p ref={label} className="curtain__label" />
    </div>
  );
}
