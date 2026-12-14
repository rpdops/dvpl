import { LEADERSHIP_MESSAGE, PEOPLE } from "@/content/company";

/** Who signed the Director’s Desk message: portrait, name, on whose behalf. */
export function Signature({ className = "", children }: { className?: string; children?: React.ReactNode }) {
  const who = PEOPLE.find((p) => p.name === LEADERSHIP_MESSAGE.author);
  return (
    <div className={`signature ${className}`} data-reveal="up">
      {who?.photo && <img className="signature__img" src={who.photo} alt={`Portrait of ${who.name}`} loading="lazy" width={88} height={88} />}
      <p>
        <strong>{LEADERSHIP_MESSAGE.author}</strong>
        <span className="muted">{LEADERSHIP_MESSAGE.onBehalfOf}</span>
        {children}
      </p>
    </div>
  );
}
