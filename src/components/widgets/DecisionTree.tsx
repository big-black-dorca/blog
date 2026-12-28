import { useState } from "preact/hooks";
import { WidgetFrame } from "./WidgetFrame";

export interface DecisionOption {
  label: string;
  detail?: string;
  next: string;
}

export interface DecisionQuestionNode {
  kind: "question";
  prompt: string;
  options: DecisionOption[];
}

export interface DecisionResultNode {
  kind: "result";
  badge?: string;
  headline: string;
  summary: string;
}

export type DecisionNode = DecisionQuestionNode | DecisionResultNode;

export interface DecisionTreeProps {
  title: string;
  subtitle?: string;
  fallbackSummary: string;
  startId: string;
  nodes: Record<string, DecisionNode>;
}

export function DecisionTree({
  title,
  subtitle,
  fallbackSummary,
  startId,
  nodes,
}: DecisionTreeProps) {
  const [history, setHistory] = useState<Array<{ nodeId: string; choiceLabel?: string }>>([
    { nodeId: startId },
  ]);

  const currentId = history[history.length - 1]?.nodeId ?? startId;
  const current = nodes[currentId];
  const readout =
    current?.kind === "result"
      ? current.badge ?? "Result"
      : `Step ${history.length}`;

  function choose(option: DecisionOption) {
    setHistory((prev) => [...prev, { nodeId: option.next, choiceLabel: option.label }]);
  }

  function jumpTo(index: number) {
    setHistory((prev) => prev.slice(0, index + 1));
  }

  function reset() {
    setHistory([{ nodeId: startId }]);
  }

  return (
    <WidgetFrame
      kicker="Instrument · Decision tree"
      title={title}
      subtitle={subtitle}
      readout={readout}
      fallbackSummary={fallbackSummary}
      onReset={history.length > 1 ? reset : undefined}
    >
      {history.length > 1 && (
        <div class="dt-trail" aria-label="Decision path">
          {history.map((step, idx) => (
            <button
              key={`${step.nodeId}-${idx}`}
              type="button"
              class="dt-crumb"
              onClick={() => jumpTo(idx)}
            >
              {idx === 0 ? "Start" : `→ ${step.choiceLabel}`}
            </button>
          ))}
        </div>
      )}

      {!current ? (
        <p>Decision node "{currentId}" is missing.</p>
      ) : current.kind === "question" ? (
        <div>
          <p class="dt-question">{current.prompt}</p>
          <div class="dt-options">
            {current.options.map((opt) => (
              <button
                key={`${currentId}-${opt.label}`}
                type="button"
                class="dt-option"
                onClick={() => choose(opt)}
              >
                <strong>{opt.label}</strong>
                {opt.detail && <span>{opt.detail}</span>}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div class="dt-result" role="status">
          <span class="dt-result-badge">{current.badge ?? "Recommendation"}</span>
          <h4>{current.headline}</h4>
          <p>{current.summary}</p>
        </div>
      )}
    </WidgetFrame>
  );
}
