import { useState } from "preact/hooks";
import { WidgetFrame } from "./WidgetFrame";

export interface SimInput {
  id: string;
  label: string;
  min: number;
  max: number;
  step?: number;
  defaultValue: number;
  unit?: string;
}

export interface SimMetric {
  label: string;
  note?: string;
  unit?: string;
  decimals?: number;
  /**
   * Declarative JSON-serializable formula:
   * - "linear": base + sum(values[term.id] * term.factor)
   * - "product": (base ?? 1) * product(values[term.id] * (term.factor ?? 1))
   * - "ratio": numerator / denominator (falls back to 0 when denominator is 0)
   */
  mode?: "linear" | "product" | "ratio";
  base?: number;
  terms?: Array<{ id: string; factor?: number }>;
  numeratorId?: string;
  denominatorId?: string;
  scale?: number;
}

export interface ParamSimulatorProps {
  title: string;
  subtitle?: string;
  fallbackSummary: string;
  inputs: SimInput[];
  metrics: SimMetric[];
}

function evaluateMetric(metric: SimMetric, values: Record<string, number>): number {
  const mode = metric.mode ?? "linear";
  if (mode === "ratio") {
    const num = metric.numeratorId ? (values[metric.numeratorId] ?? 0) : (metric.base ?? 0);
    const den = metric.denominatorId ? (values[metric.denominatorId] ?? 0) : 1;
    if (den === 0) return 0;
    return (num / den) * (metric.scale ?? 1);
  }
  if (mode === "product") {
    const start = metric.base ?? 1;
    return (metric.terms ?? []).reduce(
      (acc, t) => acc * (values[t.id] ?? 0) * (t.factor ?? 1),
      start
    );
  }
  const start = metric.base ?? 0;
  return (metric.terms ?? []).reduce(
    (acc, t) => acc + (values[t.id] ?? 0) * (t.factor ?? 1),
    start
  );
}

export function ParamSimulator({
  title,
  subtitle,
  fallbackSummary,
  inputs,
  metrics,
}: ParamSimulatorProps) {
  const defaults = Object.fromEntries(inputs.map((i) => [i.id, i.defaultValue]));
  const [values, setValues] = useState<Record<string, number>>(defaults);

  const primary = metrics[0];
  const primaryReadout = primary
    ? `${evaluateMetric(primary, values).toFixed(primary.decimals ?? 0)}${primary.unit ? ` ${primary.unit}` : ""}`
    : undefined;

  function update(id: string, raw: string) {
    const parsed = Number(raw);
    if (!Number.isNaN(parsed)) {
      setValues((prev) => ({ ...prev, [id]: parsed }));
    }
  }

  function reset() {
    setValues(defaults);
  }

  return (
    <WidgetFrame
      kicker="Instrument · Parameter simulator"
      title={title}
      subtitle={subtitle}
      readout={primaryReadout}
      fallbackSummary={fallbackSummary}
      onReset={reset}
    >
      <div class="sim-grid">
        {inputs.map((inp) => {
          const val = values[inp.id] ?? inp.defaultValue;
          return (
            <div class="sim-control" key={inp.id}>
              <div class="sim-control-head">
                <label htmlFor={`sim-${inp.id}`}>{inp.label}</label>
                <span class="sim-control-val">
                  {val}
                  {inp.unit ? ` ${inp.unit}` : ""}
                </span>
              </div>
              <input
                id={`sim-${inp.id}`}
                type="range"
                min={inp.min}
                max={inp.max}
                step={inp.step ?? 1}
                value={val}
                onInput={(e) => update(inp.id, (e.currentTarget as HTMLInputElement).value)}
              />
            </div>
          );
        })}
      </div>

      <div class="sim-metrics">
        {metrics.map((m) => {
          const computed = evaluateMetric(m, values);
          const formatted = computed.toFixed(m.decimals ?? 0);
          return (
            <div class="sim-metric" key={m.label}>
              <span class="sim-metric-label">{m.label}</span>
              <span class="sim-metric-value">
                {formatted}
                {m.unit ? ` ${m.unit}` : ""}
              </span>
              {m.note && <span class="sim-metric-note">{m.note}</span>}
            </div>
          );
        })}
      </div>
    </WidgetFrame>
  );
}
