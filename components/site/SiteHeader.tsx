"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CONTACT, NAV_GROUPS, type NavGroup } from "@/content/site";

const IMMERSIVE = /^\/realty\/evaraa\/?$/;
const DWELL = 110; // ms on another group before an open menu switches to it, so crossing the bar does not

/**
 * Primary navigation in the live site's five groups plus Contact.
 * Desktop: hovering, focusing or pressing a group drops one translucent sheet
 * the full width of the page, and the page behind it goes out of focus. The
 * sheet stays while you move between groups and only its content changes.
 * Mobile: a full-screen menu with every group listed.
 * Header tone follows the section under it (data-tone="dark").
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [tone, setTone] = useState<"light" | "dark">("light");
  const ref = useRef<HTMLElement>(null);
  const mouse = useRef(false); // was the last press a mouse?
  const timer = useRef<number>(0);

  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const h = ref.current?.getBoundingClientRect().bottom ?? 92;
      const dark = Array.from(document.querySelectorAll<HTMLElement>('[data-tone="dark"]')).some((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= h - 1 && r.bottom > h;
      });
      setTone(dark ? "dark" : "light");
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [pathname]);

  useEffect(() => {
    setDrawer(false);
    setOpen(null);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setDrawer(false);
      setOpen(null);
    };
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, []);

  // the sheet is as tall as what is in it
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !open) return;
    const fit = () => {
      const panel = el.querySelector<HTMLElement>(".nav__panel:not([hidden])");
      if (panel) el.style.setProperty("--sheet", `${panel.offsetHeight}px`);
    };
    fit();
    // scrolling on is a decision to read the page: get out of the way
    const from = window.scrollY;
    const onScroll = () => Math.abs(window.scrollY - from) > 80 && setOpen(null);
    window.addEventListener("resize", fit);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("scroll", onScroll);
    };
  }, [open]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const later = (to: string | null, ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(to), ms);
  };
  const now = (to: string | null) => {
    window.clearTimeout(timer.current);
    setOpen(to);
  };
  const isCurrent = (href: string) => {
    const base = href.split(/[?#]/)[0];
    return base !== "/" && !!pathname?.startsWith(base);
  };

  // Evaraa's immersive page brings its own header (components/evaraa); two
  // fixed bars would fight, so this one steps aside there.
  if (IMMERSIVE.test(pathname ?? "")) return null;

  return (
    <>
      <header
        ref={ref}
        className="header"
        data-tone={drawer ? "dark" : tone}
        data-open={open ? "" : undefined}
        data-drawer={drawer ? "" : undefined}
        onPointerEnter={(e) => e.pointerType === "mouse" && open && now(open)}
        onPointerLeave={(e) => e.pointerType === "mouse" && later(null, 180)}
        onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && now(null)}
      >
        <div className="header__sheet" aria-hidden />
        <Link href="/" className="header__brand" aria-label="Dee Vee Projects Limited, home">
          <img src="/media/dvpl/dvpl.png" alt="Dee Vee Projects Limited" width={1344} height={166} />
        </Link>

        <nav className="header__nav" aria-label="Primary">
          <ul className="nav">
            {NAV_GROUPS.map((g) => (
              <li key={g.title} className="nav__group">
                <button
                  type="button"
                  className="nav__top"
                  aria-expanded={open === g.title}
                  aria-controls={`nav-${g.title}`}
                  aria-current={g.links.some((l) => isCurrent(l.href)) ? "true" : undefined}
                  // a mouse has already opened it by hovering; touch and keyboard toggle it
                  onPointerEnter={(e) => e.pointerType === "mouse" && later(g.title, open ? DWELL : 40)}
                  onPointerLeave={(e) => e.pointerType === "mouse" && window.clearTimeout(timer.current)}
                  onPointerDown={(e) => (mouse.current = e.pointerType === "mouse")}
                  onClick={(e) => now(open === g.title && !(mouse.current && e.detail) ? null : g.title)}
                  onFocus={(e) => e.currentTarget.matches(":focus-visible") && now(g.title)}
                >
                  {g.title}
                </button>
                <div id={`nav-${g.title}`} className="nav__panel" hidden={open !== g.title}>
                  <Menu group={g} close={() => now(null)} />
                </div>
              </li>
            ))}
            <li>
              <Link href="/contact/" className="nav__cta" onPointerEnter={() => now(null)} onFocus={() => now(null)} aria-current={isCurrent("/contact/") ? "page" : undefined}>
                Contact
              </Link>
            </li>
          </ul>
        </nav>

        <button className="header__menu" aria-expanded={drawer} aria-controls="drawer" onClick={() => setDrawer((o) => !o)}>
          {drawer ? "Close" : "Menu"}
        </button>
      </header>

      <div className="nav-veil" data-open={open ? "" : undefined} aria-hidden />

      {drawer && (
        <nav id="drawer" className="drawer" aria-label="Primary">
          {NAV_GROUPS.map((g) => (
            <div key={g.title} className="drawer__group">
              <p className="drawer__title">{g.title}</p>
              <ul>
                {g.links.flatMap((l) => [l, ...(l.children ?? []).map((c) => ({ ...c, label: `${l.label}: ${c.label}` }))]).map((l) => (
                  <li key={l.label}>
                    <Link href={l.href}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <Link href="/contact/" className="drawer__cta">
            Contact
          </Link>
        </nav>
      )}
    </>
  );
}

/** What a group's sheet holds: its pages, large; shortcuts; and how to reach DVPL. */
function Menu({ group, close }: { group: NavGroup; close: () => void }) {
  // pages inside a page (Realty: Evaraa, 31 Marina) get their own column
  const parent = group.links.find((l) => l.children);
  const more = group.more ?? (parent && { title: parent.label, links: parent.children! });
  const contact = {
    title: "Contact",
    links: [
      { label: CONTACT.general, href: `mailto:${CONTACT.general}` },
      { label: "Offices and enquiries", href: "/contact/" },
    ],
  };
  return (
    <>
      {[{ title: group.title, links: group.links }, ...(more ? [more] : []), contact].map((col) => (
        <div key={col.title} className="nav__col">
          <p>{col.title}</p>
          <ul>
            {col.links.map((l) => (
              <li key={l.label}>
                <Link href={l.href} onClick={close}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}
