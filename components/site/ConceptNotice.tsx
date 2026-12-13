/** Always visible: this is a proposal, not DVPL's website. */
export function ConceptNotice() {
  return (
    <div className="notice" role="note">
      <span>
        Concept · Speculative redesign by VOINA for Dee Vee Projects Limited.{" "}
        <span className="notice__more">Not the official website.</span>
      </span>
      <span>
        <a href="/concept/">About this concept</a>
        <span className="notice__more">
          {" · "}
          <a href="https://www.dvplindia.in/" rel="noopener">
            dvplindia.in
          </a>
        </span>
      </span>
    </div>
  );
}
