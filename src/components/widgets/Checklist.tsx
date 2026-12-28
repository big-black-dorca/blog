import { useEffect, useState } from "preact/hooks";
import { WidgetFrame } from "./WidgetFrame";

export interface ChecklistItem {
  id: string;
  label: string;
  detail?: string;
}

export interface ChecklistProps {
  title: string;
  subtitle?: string;
  fallbackSummary: string;
  storageKey?: string;
  items: ChecklistItem[];
}

export function Checklist({
  title,
  subtitle,
  fallbackSummary,
  storageKey,
  items,
}: ChecklistProps) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!storageKey) return;
    try {
      const raw = localStorage.getItem(`bbd-chk:${storageKey}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") setChecked(parsed);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, [storageKey]);

  function toggle(id: string) {
    setChecked((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      if (storageKey) {
        try {
          localStorage.setItem(`bbd-chk:${storageKey}`, JSON.stringify(next));
        } catch {
          // Ignore storage restrictions
        }
      }
      return next;
    });
  }

  function reset() {
    setChecked({});
    if (storageKey) {
      try {
        localStorage.removeItem(`bbd-chk:${storageKey}`);
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  const completed = items.filter((item) => Boolean(checked[item.id])).length;
  const pct = items.length ? Math.round((completed / items.length) * 100) : 0;

  return (
    <WidgetFrame
      kicker="Instrument · Checklist"
      title={title}
      subtitle={subtitle}
      readout={`${completed} / ${items.length} · ${pct}%`}
      fallbackSummary={fallbackSummary}
      onReset={completed > 0 ? reset : undefined}
    >
      <div class="chk-progress-wrap">
        <div class="chk-bar" aria-hidden="true">
          <div class="chk-bar-fill" style={{ width: `${pct}%` }} />
        </div>
        <span class="chk-count">
          {completed} / {items.length} ({pct}%)
        </span>
      </div>

      <ul class="chk-list">
        {items.map((item) => {
          const isDone = Boolean(checked[item.id]);
          return (
            <li class={`chk-item ${isDone ? "done" : ""}`} key={item.id}>
              <label>
                <input
                  type="checkbox"
                  checked={isDone}
                  onChange={() => toggle(item.id)}
                />
                <span class="chk-text">
                  <strong>{item.label}</strong>
                  {item.detail && <span>{item.detail}</span>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </WidgetFrame>
  );
}
