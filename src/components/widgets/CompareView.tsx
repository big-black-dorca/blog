import { useState } from "preact/hooks";
import { WidgetFrame } from "./WidgetFrame";

export interface CompareOption {
  id: string;
  label: string;
  summary: string;
  rows: Array<{ aspect: string; value: string }>;
}

export interface CompareViewProps {
  title: string;
  subtitle?: string;
  fallbackSummary: string;
  options: CompareOption[];
  defaultOptionId?: string;
}

export function CompareView({
  title,
  subtitle,
  fallbackSummary,
  options,
  defaultOptionId,
}: CompareViewProps) {
  const initial = defaultOptionId ?? options[0]?.id ?? "";
  const [selectedId, setSelectedId] = useState(initial);
  const activeIdx = Math.max(
    0,
    options.findIndex((o) => o.id === selectedId)
  );
  const active = options[activeIdx] ?? options[0];

  return (
    <WidgetFrame
      kicker="Instrument · Comparison"
      title={title}
      subtitle={subtitle}
      readout={options.length ? `${activeIdx + 1} / ${options.length}` : undefined}
      fallbackSummary={fallbackSummary}
    >
      <div class="cmp-tabs" role="tablist" aria-label={title}>
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={opt.id === active?.id}
            class={`cmp-tab ${opt.id === active?.id ? "active" : ""}`}
            onClick={() => setSelectedId(opt.id)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {active && (
        <div class="cmp-panel" role="tabpanel">
          <p class="cmp-summary">{active.summary}</p>
          <dl class="cmp-rows">
            {active.rows.map((row) => (
              <div class="cmp-row" key={row.aspect}>
                <dt>{row.aspect}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </WidgetFrame>
  );
}
