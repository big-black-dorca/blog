import { useState } from "preact/hooks";
import { WidgetFrame } from "@/components/widgets/WidgetFrame";

type TrackId = "all" | "dancer" | "engineer" | "product-owner";

interface EpisodeItem {
  num: number;
  title: string;
  hook: string;
  href?: string;
  forYou?: Partial<Record<Exclude<TrackId, "all">, string>>;
}

interface ActGroup {
  name: string;
  episodes: EpisodeItem[];
}

const TRACKS: Array<{
  id: TrackId;
  label: string;
  summary: string;
  readout: string;
}> = [
  {
    id: "all",
    label: "All of them",
    summary: "Ten episodes, two or three minutes each. Read them in order, or pick a recommended track.",
    readout: "10 episodes · ~25 min",
  },
  {
    id: "dancer",
    label: "Dancer",
    summary: "Recommended track for dancers: start with 1, 6, 9 and 10. About ten minutes in all.",
    readout: "4 episodes · ~10 min",
  },
  {
    id: "engineer",
    label: "Engineer",
    summary: "Recommended track for engineers: start with 4, 5, 7 and 8. About ten minutes in all.",
    readout: "4 episodes · ~10 min",
  },
  {
    id: "product-owner",
    label: "Product owner",
    summary: "Recommended track for product owners: start with 2, 3, 8 and 10. About ten minutes in all.",
    readout: "4 episodes · ~10 min",
  },
];

const ACTS: ActGroup[] = [
  {
    name: "The beginning",
    episodes: [
      {
        num: 1,
        title: "The dance with no sheet music",
        hook: "An old wish, and an AI that asked the questions.",
        href: "/posts/build-my-dance-no-sheet-music/",
        forYou: {
          dancer: "where one move ends decides what you can dance next.",
        },
      },
      {
        num: 2,
        title: "I hired a team and became its message bus",
        hook: "The slowest part of the team was me.",
        href: "/posts/build-my-dance-message-bus/",
        forYou: {
          "product-owner": "how to stop being the slowest part of your own team.",
        },
      },
      {
        num: 3,
        title: "The reviewer who refused",
        hook: "An agent told me no, and it was right.",
        href: "/posts/build-my-dance-reviewer-who-refused/",
        forYou: {
          "product-owner": "why you want an agent that can tell you no.",
        },
      },
    ],
  },
  {
    name: "When things broke",
    episodes: [
      {
        num: 4,
        title: "The warnings were all there",
        hook: "Three warnings, one merge and a quarter of an hour.",
        href: "/posts/build-my-dance-warnings-were-all-there/",
        forYou: {
          engineer: "why a written warning never stopped a merge.",
        },
      },
      {
        num: 5,
        title: "The inbox for an agent that couldn’t edit",
        hook: "A clever workaround, and what it was trying to tell me.",
        href: "/posts/build-my-dance-inbox-for-an-agent/",
        forYou: {
          engineer: "when a clever workaround means the setup is wrong.",
        },
      },
      {
        num: 6,
        title: "That’s not the Guapea I know",
        hook: "Good sources, high confidence and a different dance.",
        forYou: {
          dancer: "one name, two dances, and nobody is wrong.",
        },
      },
    ],
  },
  {
    name: "Letting go of the controls",
    episodes: [
      {
        num: 7,
        title: "The manager that wasn’t allowed to touch anything",
        hook: "A manager with no AI and no permissions.",
        forYou: {
          engineer: "handing out work with plain code instead of a model.",
        },
      },
      {
        num: 8,
        title: "The wrong villain",
        hook: "I knew who was eating the budget. I was wrong.",
        forYou: {
          engineer: "measure your build minutes before you cut anything.",
          "product-owner": "what to check before you blame the obvious cost.",
        },
      },
    ],
  },
  {
    name: "What it was all for",
    episodes: [
      {
        num: 9,
        title: "The map I’d wished for",
        hook: "The wish from episode 1, on a screen.",
        forYou: {
          dancer: "a visual cheat sheet of where each move can take you.",
        },
      },
      {
        num: 10,
        title: "300+ merged changes, and the test group hasn’t started",
        hook: "The most uncomfortable number, and how you can join the alpha.",
        forYou: {
          dancer: "how to try the app and tell me what I got wrong.",
          "product-owner": "shipping a lot is not the same as learning from users.",
        },
      },
    ],
  },
];

const FALLBACK_SUMMARY =
  "Season 1 has ten episodes: (1) The dance with no sheet music, (2) I hired a team and became its message bus, (3) The reviewer who refused, (4) The warnings were all there, (5) The inbox for an agent that couldn't edit, (6) That's not the Guapea I know, (7) The manager that wasn't allowed to touch anything, (8) The wrong villain, (9) The map I'd wished for, and (10) 300+ merged changes, and the test group hasn't started. Recommended tracks: Dancers (1, 6, 9, 10), Engineers (4, 5, 7, 8), Product owners (2, 3, 8, 10).";

export interface PublishedDateMeta {
  label: string;
  iso: string;
}

export interface ShoesGuideProps {
  publishedDates?: Record<string, PublishedDateMeta>;
}

export function ShoesGuide({ publishedDates }: ShoesGuideProps = {}) {
  const [track, setTrack] = useState<TrackId>("all");
  const activeTrack = TRACKS.find((t) => t.id === track) ?? TRACKS[0];

  return (
    <WidgetFrame
      kicker="Interactive · Recommended tracks"
      title="Whose shoes are you dancing in today?"
      readout={activeTrack.readout}
      fallbackSummary={FALLBACK_SUMMARY}
      onReset={track !== "all" ? () => setTrack("all") : undefined}
      resetLabel="Show all"
    >
      <div class="cmp-tabs" role="tablist" aria-label="Choose a recommended reading track">
        {TRACKS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={track === t.id}
            class={`cmp-tab ${track === t.id ? "active" : ""}`}
            onClick={() => setTrack(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <p class="shoes-summary" role="status">
        {activeTrack.summary}
      </p>

      {ACTS.map((act) => (
        <div class="shoes-act" key={act.name}>
          <h4 class="shoes-act-title">{act.name}</h4>
          <ol class="shoes-list">
            {act.episodes.map((ep) => {
              const forYouText = track === "all" ? undefined : ep.forYou?.[track];
              const isHighlighted = track !== "all" && Boolean(forYouText);
              const isDimmed = track !== "all" && !forYouText;
              const pub = ep.href ? publishedDates?.[ep.href] : undefined;

              return (
                <li
                  key={ep.num}
                  class={`shoes-item ${isHighlighted ? "is-highlighted" : ""} ${
                    isDimmed ? "is-dimmed" : ""
                  }`}
                >
                  <span class="shoes-num">{ep.num}</span>
                  <div class="shoes-item-body">
                    <div class="shoes-item-head">
                      {ep.href ? (
                        <a class="shoes-title" href={ep.href}>
                          {ep.title}
                        </a>
                      ) : (
                        <span class="shoes-title">{ep.title}</span>
                      )}
                      <div class="shoes-item-meta">
                        {pub && (
                          <time class="shoes-date" datetime={pub.iso}>
                            {pub.label}
                          </time>
                        )}
                        {ep.href ? (
                          <span class="shoes-stage is-live">Read now</span>
                        ) : (
                          <span class="shoes-stage">Coming soon</span>
                        )}
                      </div>
                    </div>
                    <p class="shoes-hook">{ep.hook}</p>
                    {forYouText && (
                      <p class="shoes-for-you">
                        <strong>For you</strong>
                        {forYouText}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </WidgetFrame>
  );
}
