import { useState } from "preact/hooks";
import { WidgetFrame } from "./WidgetFrame";

export interface DataComparisonBar {
  label: string;
  value: number;
  displayValue: string;
  detail?: string;
  series?: 1 | 2 | 3 | 4;
}

export interface DataComparisonStat {
  value: string;
  label: string;
  detail?: string;
}

export interface DataComparisonTab {
  id: string;
  label: string;
  confidence: string;
  confidenceTone?: "live" | "warn" | "neutral";
  caption?: string;
  bars?: DataComparisonBar[];
  stat?: DataComparisonStat;
}

export interface DataComparisonProps {
  title: string;
  subtitle?: string;
  kicker?: string;
  fallbackSummary: string;
  tabs: DataComparisonTab[];
  defaultTabId?: string;
}

export function DataComparison({
  title,
  subtitle,
  kicker = "Instrument · Data",
  fallbackSummary,
  tabs,
  defaultTabId,
}: DataComparisonProps) {
  const [activeId, setActiveId] = useState(defaultTabId ?? tabs[0]?.id ?? "");
  const active = tabs.find((t) => t.id === activeId) ?? tabs[0];

  if (!active) return null;

  const bars = active.bars ?? [];
  const maxVal = bars.reduce((max, b) => Math.max(max, b.value), 0) || 1;
  const toneClass = active.confidenceTone ? `dc-badge-${active.confidenceTone}` : "dc-badge-neutral";

  return (
    <WidgetFrame
      kicker={kicker}
      title={title}
      subtitle={subtitle}
      readout={active.confidence}
      fallbackSummary={fallbackSummary}
    >
      {tabs.length > 1 && (
        <div class="cmp-tabs" role="tablist" aria-label={title}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tab.id === active.id}
              class={`cmp-tab ${tab.id === active.id ? "active" : ""}`}
              onClick={() => setActiveId(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      <div class="dc-panel" role={tabs.length > 1 ? "tabpanel" : undefined}>
        <div class="dc-meta">
          <span class={`dc-badge ${toneClass}`}>{active.confidence}</span>
          {active.caption && <span class="dc-caption">{active.caption}</span>}
        </div>

        {active.stat && (
          <div class="dc-stat">
            <span class="dc-stat-value">{active.stat.value}</span>
            <strong class="dc-stat-label">{active.stat.label}</strong>
            {active.stat.detail && <p class="dc-stat-detail">{active.stat.detail}</p>}
          </div>
        )}

        {bars.length > 0 && (
          <div class="dc-bars">
            {bars.map((bar, idx) => {
              const widthPct =
                bar.value <= 0 ? 2 : Math.max(4, Math.min(100, Math.round((bar.value / maxVal) * 100)));
              const series = bar.series ?? ((idx === 0 ? 2 : 1) as 1 | 2 | 3 | 4);
              return (
                <div class="bar-row" key={bar.label}>
                  <div class="bar-label-line">
                    <strong>{bar.label}</strong>
                    <span>
                      {bar.displayValue}
                      {bar.detail ? ` · ${bar.detail}` : ""}
                    </span>
                  </div>
                  <div class="bar-track" aria-hidden="true">
                    <div
                      class={`bar-fill series-${series}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </WidgetFrame>
  );
}
