/** Numbered section rule: the structural spine of every page. */
export function SectionIndex({ n, label, aside }: { n: string; label: string; aside?: string }) {
  return (
    <div className="index">
      <span className="index__n">{n}</span>
      <span className="index__label">{label}</span>
      {aside && <span className="index__aside">{aside}</span>}
    </div>
  );
}
