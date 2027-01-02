import { useState } from "preact/hooks";
import { WidgetFrame } from "@/components/widgets/WidgetFrame";

type ViewId = "all" | "route" | "garahe";

export interface PublishedRouteMeta {
  label: string;
  iso: string;
}

export interface BarkerRouteMapProps {
  publishedDates?: Record<string, PublishedRouteMeta>;
}

interface RouteItem {
  code: string;
  stage: string;
  title: string;
  hook: string;
  href?: string;
  detail?: string;
}

interface RouteGroup {
  id: "route" | "garahe";
  name: string;
  items: RouteItem[];
}

const VIEWS: Array<{
  id: ViewId;
  label: string;
  summary: string;
  readout: string;
}> = [
  {
    id: "all",
    label: "Full route",
    summary:
      "Five stops and a Lugar lang epilogue in order, plus two standalone Garahe bays you can read anytime.",
    readout: "8 posts · ~20 min",
  },
  {
    id: "route",
    label: "Main route",
    summary:
      "Follow one change from the terminal line (Linya) to arrival (Naabot na), ending with Lugar lang.",
    readout: "6 posts · ~15 min",
  },
  {
    id: "garahe",
    label: "Garahe (Garage)",
    summary:
      "Two standalone bays under the hood—how the jeepney is painted (Pintal) and fuelled (Krudo).",
    readout: "2 posts · ~5 min",
  },
];

const GROUPS: RouteGroup[] = [
  {
    id: "route",
    name: "Main route · Read in order",
    items: [
      {
        code: "1",
        stage: "Linya (In line)",
        title: "The loudest person at the terminal",
        hook: "A barker with no AI, and the list of what it is forbidden to do.",
        href: "/posts/barker-loudest-person-at-the-terminal/",
        detail: "Barker’s voice: none yet",
      },
      {
        code: "2",
        stage: "Nakasakay (On board)",
        title: "Barker-in-training",
        hook: "It practises on 150 old trips, watches 70 live ones, and catches its worst habit in a notebook.",
        href: "/posts/barker-in-training/",
        detail: "Barker’s voice: writes in a notebook",
      },
      {
        code: "3",
        stage: "Inspector nisakay (Under review)",
        title: "Try again later",
        hook: "The review finished, Barker never heard, and a one-word diff separated “not yet” from “never.”",
        href: "/posts/barker-try-again-later/",
        detail: "Barker’s voice: calls reviewers · real private-repo diff",
      },
      {
        code: "4",
        stage: "Andam na (Ready)",
        title: "No points for saying yes",
        hook: "Designing a dashboard I actually enjoy opening—without rewarding fast rubber-stamping.",
        href: "/posts/barker-no-points-for-saying-yes/",
        detail: "Barker’s voice: asks for my OK",
      },
      {
        code: "5",
        stage: "Naabot na (Arrived)",
        title: "The count that missed its own successes",
        hook: "The smoothest changes merged too fast for the Promosyon meter to see—and I moved the finish line too.",
        href: "/posts/barker-count-that-missed-its-own-successes/",
        detail: "Barker’s voice: has to earn more · real private-repo diff",
      },
      {
        code: "End",
        stage: "Lugar lang (End of the line)",
        title: "One minute of work, six of waiting",
        hook: "Jeepneys leave when they’re full. Mine left on a 15-minute clock—and I was still the human messenger.",
        href: "/posts/barker-one-minute-of-work-six-of-waiting/",
        detail: "Epilogue · leaves on real signals",
      },
    ],
  },
  {
    id: "garahe",
    name: "Garahe (The garage) · Read in any order",
    items: [
      {
        code: "G1",
        stage: "Pintal (Jeepney paint)",
        title: "Sakay na!",
        hook: "Software that speaks Cebuano in Barcelona, plain mode for visitors, and a terminal redrawn from the sea.",
        href: "/posts/barker-sakay-na/",
      },
      {
        code: "G2",
        stage: "Krudo (Fuel)",
        title: "The dashboard that ate the day",
        hook: "Five million free database rows, one impatient refresh button, and why fixing the queries beat paying $5 a month.",
        href: "/posts/barker-dashboard-that-ate-the-day/",
      },
    ],
  },
];

const FALLBACK_SUMMARY =
  "Barker Season 1 has five stops plus a Lugar lang epilogue on the main route: (1) Linya — The loudest person at the terminal, (2) Nakasakay — Barker-in-training, (3) Inspector nisakay — Try again later, (4) Andam na — No points for saying yes, (5) Naabot na — The count that missed its own successes, and Epilogue: Lugar lang — One minute of work, six of waiting. Two standalone Garahe bays cover Pintal (Jeepney paint: Sakay na!) and Krudo (Fuel: The dashboard that ate the day).";

export function BarkerRouteMap({ publishedDates }: BarkerRouteMapProps = {}) {
  const [view, setView] = useState<ViewId>("all");
  const activeView = VIEWS.find((v) => v.id === view) ?? VIEWS[0];

  return (
    <WidgetFrame
      kicker="Interactive · Route map"
      title="Where do you want to hop on?"
      readout={activeView.readout}
      fallbackSummary={FALLBACK_SUMMARY}
      onReset={view !== "all" ? () => setView("all") : undefined}
      resetLabel="Show all"
    >
      <div class="cmp-tabs" role="tablist" aria-label="Filter route or garahe">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={view === v.id}
            class={`cmp-tab ${view === v.id ? "active" : ""}`}
            onClick={() => setView(v.id)}
          >
            {v.label}
          </button>
        ))}
      </div>

      <p class="shoes-summary" role="status">
        {activeView.summary}
      </p>

      {GROUPS.map((group) => {
        const isHighlighted = view !== "all" && view === group.id;
        const isDimmed = view !== "all" && view !== group.id;

        return (
          <div class="shoes-act" key={group.id}>
            <h4 class="shoes-act-title">{group.name}</h4>
            <ol class="shoes-list">
              {group.items.map((item) => {
                const pub = item.href ? publishedDates?.[item.href] : undefined;
                const isLive = Boolean(item.href && pub);

                return (
                  <li
                    key={`${group.id}-${item.code}`}
                    class={`shoes-item ${isHighlighted ? "is-highlighted" : ""} ${
                      isDimmed ? "is-dimmed" : ""
                    }`}
                  >
                    <span class="shoes-num">{item.code}</span>
                    <div class="shoes-item-body">
                      <div class="shoes-item-head">
                        {isLive && item.href ? (
                          <a class="shoes-title" href={item.href}>
                            {item.title}
                          </a>
                        ) : (
                          <span class="shoes-title">{item.title}</span>
                        )}
                        <div class="shoes-item-meta">
                          {pub && (
                            <time class="shoes-date" datetime={pub.iso}>
                              {pub.label}
                            </time>
                          )}
                          {isLive ? (
                            <span class="shoes-stage is-live">Read now</span>
                          ) : (
                            <span class="shoes-stage">Coming soon</span>
                          )}
                        </div>
                      </div>
                      <p class="shoes-hook">{item.hook}</p>
                      <p class="shoes-for-you">
                        <strong>{item.stage}</strong>
                        {item.detail ? `· ${item.detail}` : ""}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        );
      })}
    </WidgetFrame>
  );
}
