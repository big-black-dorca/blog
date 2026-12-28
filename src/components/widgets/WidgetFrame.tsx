import type { ComponentChildren } from "preact";

export interface WidgetFrameProps {
  kicker?: string;
  title: string;
  subtitle?: string;
  readout?: string;
  fallbackSummary: string;
  onReset?: () => void;
  resetLabel?: string;
  children: ComponentChildren;
}

export function WidgetFrame({
  kicker = "Interactive",
  title,
  subtitle,
  readout,
  fallbackSummary,
  onReset,
  resetLabel = "Reset",
  children,
}: WidgetFrameProps) {
  return (
    <section class="widget-frame" aria-label={title}>
      <div class="widget-bar">
        <span class="widget-kicker">
          <span class="widget-dot" aria-hidden="true" />
          {kicker}
        </span>
        <div class="widget-bar-right">
          {readout && <span class="widget-readout">{readout}</span>}
          {onReset && (
            <button type="button" class="widget-reset" onClick={onReset}>
              {resetLabel}
            </button>
          )}
        </div>
      </div>
      <header class="widget-head">
        <h3 class="widget-title">{title}</h3>
        {subtitle && <p class="widget-subtitle">{subtitle}</p>}
      </header>
      <div class="widget-body">
        {children}
        <noscript>
          <div class="widget-fallback">
            <strong>Interactive widget summary:</strong> {fallbackSummary}
          </div>
        </noscript>
      </div>
    </section>
  );
}
