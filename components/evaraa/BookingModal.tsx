"use client";

import { useEffect, useId, useRef, useState } from "react";
import { REALTY } from "@/content/site";
import { EVARAA, HOME_CODES } from "./data";

const SLOTS = ["10 am – 12 pm", "12 – 2 pm", "2 – 4 pm", "4 – 6 pm"];

type Props = { open: boolean; onClose: () => void; floor: number; home: string | null };

/**
 * Site-visit request. Validates, then says plainly that nothing was sent,
 * like the contact form: online bookings are not connected.
 */
export function BookingModal({ open, onClose, floor, home }: Props) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const back = useRef<Element | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [choice, setChoice] = useState("");

  const today = new Date();
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const min = iso(new Date(today.getTime() + 86400000));

  useEffect(() => {
    if (!open) return;
    back.current = document.activeElement;
    setDone(null);
    setErrors({});
    setChoice(home ? `Floor ${floor} — Home ${home}` : "");
    const t = window.setTimeout(() => box.current?.querySelector<HTMLElement>("input, button")?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
      if (e.key === "Tab" && box.current) {
        const f = Array.from(box.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input, select, textarea")).filter((n) => n.offsetParent !== null);
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey, true);
      (back.current as HTMLElement | null)?.focus?.();
    };
  }, [open, floor, home, onClose]);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const err: Record<string, string> = {};
    const name = String(d.get("name") ?? "").trim();
    const phone = String(d.get("phone") ?? "").replace(/[\s-]/g, "");
    if (!name) err.name = "Please tell us your name.";
    if (!/^(\+?91)?[6-9]\d{9}$/.test(phone)) err.phone = "Please enter a 10-digit mobile number.";
    if (!d.get("date")) err.date = "Please choose a day.";
    if (!d.get("slot")) err.slot = "Please choose a time.";
    setErrors(err);
    if (Object.keys(err).length) {
      box.current?.querySelector<HTMLElement>(`[name="${Object.keys(err)[0]}"]`)?.focus();
      return;
    }
    const when = new Date(String(d.get("date"))).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
    setDone(`${name.split(" ")[0]}, we have your request for ${when}, ${d.get("slot")}${d.get("home") ? `, to see ${d.get("home")}` : ""}.`);
  };

  const options: string[] = [];
  for (const c of HOME_CODES) options.push(`Floor ${floor} — Home ${c}`);

  return (
    <div className="ev-modal" data-open={open ? "" : undefined} aria-hidden={!open} onClick={(e) => e.target === e.currentTarget && onClose()}>
      {open && (
        <div ref={box} className="ev-modal__box" role="dialog" aria-modal="true" aria-labelledby={`${id}-t`}>
          <button type="button" className="ev-modal__x" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
              <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
          {done ? (
            <div className="ev-modal__done" role="status">
              <p className="ev-eyebrow">Site visit · {EVARAA.name}</p>
              <h2 id={`${id}-t`} className="ev-modal__title">
                Thank you.
              </h2>
              <p>{done}</p>
              <p className="ev-modal__note">
                <strong>Your request was not sent:</strong> online bookings are not connected yet. Please call{" "}
                <a href={`tel:${REALTY.contact.phones[0].replace(/\s/g, "")}`}>{REALTY.contact.phones[0]}</a> or write to{" "}
                <a href={`mailto:${REALTY.contact.email}`}>{REALTY.contact.email}</a> to confirm.
              </p>
              <button type="button" className="ev-btn ev-btn--solid" onClick={onClose}>
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <p className="ev-eyebrow">{EVARAA.wordmark} · Naya Raipur</p>
              <h2 id={`${id}-t`} className="ev-modal__title">
                Book a visit
              </h2>
              <p className="ev-modal__lead">See the show home and the site with our sales team. We will call to confirm.</p>
              <div className="ev-field">
                <label htmlFor={`${id}-name`}>Name</label>
                <input id={`${id}-name`} name="name" autoComplete="name" aria-invalid={!!errors.name} aria-describedby={errors.name ? `${id}-name-e` : undefined} />
                {errors.name && <span id={`${id}-name-e`} className="ev-err">{errors.name}</span>}
              </div>
              <div className="ev-field">
                <label htmlFor={`${id}-phone`}>Mobile</label>
                <input id={`${id}-phone`} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+91" aria-invalid={!!errors.phone} aria-describedby={errors.phone ? `${id}-phone-e` : undefined} />
                {errors.phone && <span id={`${id}-phone-e`} className="ev-err">{errors.phone}</span>}
              </div>
              <div className="ev-field">
                <label htmlFor={`${id}-date`}>Preferred day</label>
                <input id={`${id}-date`} name="date" type="date" min={min} aria-invalid={!!errors.date} aria-describedby={errors.date ? `${id}-date-e` : undefined} />
                {errors.date && <span id={`${id}-date-e`} className="ev-err">{errors.date}</span>}
              </div>
              <fieldset className="ev-field ev-slots" aria-invalid={!!errors.slot}>
                <legend>Time</legend>
                <div>
                  {SLOTS.map((s) => (
                    <label key={s} className="ev-slot">
                      <input type="radio" name="slot" value={s} />
                      <span>{s}</span>
                    </label>
                  ))}
                </div>
                {errors.slot && <span className="ev-err">{errors.slot}</span>}
              </fieldset>
              <div className="ev-field">
                <label htmlFor={`${id}-home`}>Home</label>
                <select id={`${id}-home`} name="home" value={choice} onChange={(e) => setChoice(e.target.value)}>
                  <option value="">Not sure yet</option>
                  {options.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="ev-btn ev-btn--solid ev-btn--wide">
                Request the visit
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
