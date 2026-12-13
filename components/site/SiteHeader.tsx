"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { NAV } from "@/content/site";

/**
 * Header tone follows whatever section sits under it: sections marked
 * data-tone="dark" switch it to light text without a background.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [tone, setTone] = useState<"light" | "dark">("light");
  const ref = useRef<HTMLElement>(null);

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

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header ref={ref} className="header" data-tone={open ? "dark" : tone} style={open ? { background: "var(--night)" } : undefined}>
        <Link href="/" className="header__brand" aria-label="Dee Vee Projects Limited, home">
          <img src="/media/dvpl/dvpl.png" alt="Dee Vee Projects Limited" width={1344} height={166} />
        </Link>
        <nav className="header__nav" aria-label="Primary">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={pathname?.startsWith(n.href) ? "page" : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>
        <button className="header__menu" aria-expanded={open} aria-controls="drawer" onClick={() => setOpen((o) => !o)}>
          {open ? "Close" : "Menu"}
        </button>
      </header>
      {open && (
        <nav id="drawer" className="drawer" aria-label="Primary">
          {NAV.map((n, i) => (
            <Link key={n.href} href={n.href}>
              {n.label}
              <span>{String(i + 1).padStart(2, "0")}</span>
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
