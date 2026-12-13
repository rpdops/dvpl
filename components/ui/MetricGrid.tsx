import type { Metric } from "@/content/types";

const fmt = (n: number) => n.toLocaleString("en-IN");

/** Swiss numerical block. Reads correctly with no animation at all. */
export function MetricGrid({ metrics }: { metrics: Metric[] }) {
  return (
    <dl className="metrics" data-reveal="stagger">
      {metrics.map((m) => (
        <div className="metric" key={m.id}>
          <dd className="metric__value">
            {m.prefix}
            <span data-count={m.value}>{fmt(m.value)}</span>
            {m.suffix && <sup>{m.suffix}</sup>}
            {m.unit && <span className="metric__unit">{m.unit}</span>}
          </dd>
          <dt className="metric__label">{m.label}</dt>
          {m.note && <dd className="metric__note small">{m.note}</dd>}
        </div>
      ))}
    </dl>
  );
}
