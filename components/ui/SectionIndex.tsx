/** Section label: one plain line above a hairline. No numbering, no asides. */
export function SectionIndex({ label }: { label: string }) {
  return (
    <p className="index" data-reveal="rule">
      {label}
    </p>
  );
}
