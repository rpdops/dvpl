"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { NAV_GROUPS } from "@/content/site";

/**
 * Primary navigation in the live site's five groups plus Contact.
 * Desktop: each group opens a panel on hover, focus or click.
 * Mobile: a full-screen menu with every group listed.
 * Header tone follows the section under it (data-tone="dark").
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [tone, setTone] = useState<"light" | "dark">("light");
  const ref = useRef<HTMLElement>(null);
  const closeTimer = useRef<number>(0);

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

  const enter = (t: string) => {
    window.clearTimeout(closeTimer.current);
    setOpen(t);
  };
  const leave = () => {
    closeTimer.current = window.setTimeout(() => setOpen(null), 160);
  };
  const isCurrent = (href: string) => {
    const base = href.split(/[?#]/)[0];
    return base !== "/" && !!pathname?.startsWith(base);
  };

  return (
    <>
      <header ref={ref} className="header" data-tone={drawer ? "dark" : tone} data-open={open ? "" : undefined} style={drawer ? { background: "var(--night)" } : undefined}>
        <Link href="/" className="header__brand" aria-label="Dee Vee Projects Limited, home">
          <img src="/media/dvpl/dvpl.png" alt="Dee Vee Projects Limited" width={1344} height={166} />
        </Link>

        <nav className="header__nav" aria-label="Primary">
          <ul className="nav">
            {NAV_GROUPS.map((g) => (
              <li key={g.title} className="nav__group" onMouseEnter={() => enter(g.title)} onMouseLeave={leave}>
                <button
                  type="button"
                  className="nav__top"
                  aria-expanded={open === g.title}
                  aria-controls={`nav-${g.title}`}
                  aria-current={g.links.some((l) => isCurrent(l.href)) ? "true" : undefined}
                  onClick={() => setOpen((o) => (o === g.title ? null : g.title))}
                  onFocus={() => enter(g.title)}
                >
                  {g.title}
                </button>
                <div id={`nav-${g.title}`} className="nav__panel" hidden={open !== g.title}>
                  <ul>
                    {g.links.map((l) => (
                      <li key={l.label}>
                        <Link href={l.href} onClick={() => setOpen(null)}>
                          {l.label}
                        </Link>
                        {l.children && (
                          <ul className="nav__sub">
                            {l.children.map((c) => (
                              <li key={c.label}>
                                <Link href={c.href} onClick={() => setOpen(null)}>
                                  {c.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
            <li>
              <Link href="/contact/" className="nav__cta" aria-current={isCurrent("/contact/") ? "page" : undefined}>
                Contact
              </Link>
            </li>
          </ul>
        </nav>

        <button className="header__menu" aria-expanded={drawer} aria-controls="drawer" onClick={() => setDrawer((o) => !o)}>
          {drawer ? "Close" : "Menu"}
        </button>
      </header>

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
