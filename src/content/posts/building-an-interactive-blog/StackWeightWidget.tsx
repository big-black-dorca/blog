import { useState } from "preact/hooks";
import { WidgetFrame } from "@/components/widgets/WidgetFrame";

type ScenarioId = "prose" | "one-widget" | "flagship";

interface StackBar {
  name: string;
  kb: number;
  series: 1 | 2 | 3 | 4;
  note: string;
}

const SCENARIOS: Record<
  ScenarioId,
  { label: string; description: string; stacks: StackBar[] }
> = {
  prose: {
    label: "Pure prose (0 widgets)",
    description:
      "Plain Markdown/MDX article with code blocks and images. Islands frameworks ship zero UI framework runtime.",
    stacks: [
      { name: "Astro + Preact (this blog)", kb: 0, series: 1, note: "0 KB framework JS" },
      { name: "Eleventy + is-land", kb: 0, series: 2, note: "0 KB framework JS" },
      { name: "Astro + React", kb: 0, series: 3, note: "0 KB framework JS" },
      { name: "SvelteKit (static SPA)", kb: 16, series: 4, note: "Client router + runtime" },
      { name: "Next.js (static export)", kb: 88, series: 4, note: "React + Next client router" },
    ],
  },
  "one-widget": {
    label: "Standard (1 widget)",
    description:
      "One interactive decision tree or comparison widget hydrated lazily with client:visible.",
    stacks: [
      { name: "Astro + Preact (this blog)", kb: 5, series: 1, note: "~3.5 KB Preact + ~1.5 KB widget" },
      { name: "Eleventy + is-land + Preact", kb: 6, series: 2, note: "is-land wrapper + Preact + widget" },
      { name: "SvelteKit (static)", kb: 19, series: 2, note: "Router + compiled widget" },
      { name: "Astro + React", kb: 44, series: 3, note: "~42 KB React + widget" },
      { name: "Next.js (static export)", kb: 92, series: 4, note: "React + Next router + widget" },
    ],
  },
  flagship: {
    label: "Flagship (3 widgets)",
    description:
      "Heavy project breakdown with a simulator, decision tree, and custom Tier 2 visualization.",
    stacks: [
      { name: "Astro + Preact (this blog)", kb: 9, series: 1, note: "Shared Preact runtime + 3 lazy islands" },
      { name: "Eleventy + is-land + Preact", kb: 11, series: 2, note: "Custom bundler chunks + Preact" },
      { name: "SvelteKit (static)", kb: 24, series: 2, note: "Router + 3 compiled components" },
      { name: "Astro + React", kb: 49, series: 3, note: "Shared React runtime + 3 islands" },
      { name: "Next.js (static export)", kb: 98, series: 4, note: "Full React/Next runtime + 3 widgets" },
    ],
  },
};

export function StackWeightWidget() {
  const [scenario, setScenario] = useState<ScenarioId>("one-widget");
  const current = SCENARIOS[scenario];
  const primary = current.stacks[0];
  const maxKb = 100;

  return (
    <WidgetFrame
      kicker="Instrument · Tier 2 custom"
      title="Client JavaScript Payload by Post Type"
      subtitle="Approximate gzipped framework + widget JS shipped to a reader's browser (excluding optional Giscus iframe)."
      readout={primary ? `${primary.kb} KB gz` : undefined}
      fallbackSummary="Pure prose posts ship 0 KB of framework JS in Astro + Preact; posts with 1 to 3 interactive widgets ship roughly 5–9 KB gzipped versus 44–49 KB for Astro + React or 88–98 KB for Next.js static export."
    >
      <div class="cmp-tabs" role="tablist" aria-label="Post scenario">
        {(Object.keys(SCENARIOS) as ScenarioId[]).map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={scenario === id}
            class={`cmp-tab ${scenario === id ? "active" : ""}`}
            onClick={() => setScenario(id)}
          >
            {SCENARIOS[id].label}
          </button>
        ))}
      </div>

      <p class="cmp-summary">{current.description}</p>

      <div>
        {current.stacks.map((stack) => {
          const widthPct = stack.kb === 0 ? 2 : Math.min(100, Math.round((stack.kb / maxKb) * 100));
          return (
            <div class="bar-row" key={stack.name}>
              <div class="bar-label-line">
                <strong>{stack.name}</strong>
                <span>
                  {stack.kb} KB gz · {stack.note}
                </span>
              </div>
              <div class="bar-track" aria-hidden="true">
                <div
                  class={`bar-fill series-${stack.series}`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </WidgetFrame>
  );
}
