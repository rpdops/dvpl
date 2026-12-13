/** Technical metadata table. Empty values are dropped, never shown as "N/A". */
export function Spec({ rows }: { rows: [string, React.ReactNode | undefined | null | false][] }) {
  const shown = rows.filter(([, v]) => v !== undefined && v !== null && v !== false && v !== "");
  if (!shown.length) return null;
  return (
    <dl className="spec">
      {shown.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
