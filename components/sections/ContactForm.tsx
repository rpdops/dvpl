"use client";

import { useState } from "react";

const TOPICS = ["General enquiry", "Business development", "Vendors and subcontractors", "Realty", "Careers"];

/**
 * Accessible enquiry form. NOT CONNECTED: there is no backend in this
 * concept. It validates, then says plainly that nothing was sent and gives
 * the email route. Integration requirement is documented in README.
 */
export function ContactForm() {
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "");
    const phone = String(f.get("phone") ?? "");
    if (!String(f.get("name") ?? "").trim() || !email.trim() || !String(f.get("message") ?? "").trim()) {
      setError("Please fill in name, email and message.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (phone && !/^[6-9]\d{9}$/.test(phone.replace(/\D/g, "").slice(-10))) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    setError("");
    setDone(true);
  };

  if (done)
    return (
      <div className="form__note" role="status">
        <p>
          <strong>Nothing was sent.</strong> This is a design concept and the form is not connected to DVPL. Please write to{" "}
          <a className="link" href="mailto:info@dvplindia.in">
            info@dvplindia.in
          </a>
          .
        </p>
      </div>
    );

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label htmlFor="cf-name">Name *</label>
        <input id="cf-name" name="name" autoComplete="name" required />
      </div>
      <div className="field">
        <label htmlFor="cf-org">Organisation</label>
        <input id="cf-org" name="org" autoComplete="organization" />
      </div>
      <div className="field">
        <label htmlFor="cf-email">Email *</label>
        <input id="cf-email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="cf-phone">Mobile</label>
        <input id="cf-phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" />
      </div>
      <div className="field full">
        <label htmlFor="cf-topic">Enquiry type</label>
        <select id="cf-topic" name="topic" defaultValue={TOPICS[0]}>
          {TOPICS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="field full">
        <label htmlFor="cf-msg">Message *</label>
        <textarea id="cf-msg" name="message" required />
      </div>
      {error && (
        <p className="full form__note" role="alert">
          {error}
        </p>
      )}
      <div className="full" style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
        <button className="btn btn--solid" type="submit">
          Send enquiry
        </button>
        <span className="small muted">Concept: this form is not connected and sends nothing.</span>
      </div>
    </form>
  );
}
