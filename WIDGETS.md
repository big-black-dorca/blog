# Interactive Widgets & Editorial Components Guide (`blog.bigblackdorca.dev`)

This blog uses **Astro 7 Islands + Preact** (`client:visible`) styled with the canonical **Pelagic Lagoon** design system (`src/styles/tokens.css`). Plain prose posts ship **0 KB** of framework JS; interactive widgets hydrate lazily when scrolled into view.

---

## Editorial Instrument Geometry

All interactive widgets follow the **Editorial Instrument** visual grammar:
- **Crisp & Flat-Layered:** Elevated belly card (`--belly-elev`), `1px solid var(--rule-belly)`, `10px` (`--radius-card`) corners, **zero drop shadows**.
- **Instrument Header Bar:** Tinted top strip (`--belly-tint`) with a Pelagic Lagoon (`--accent`) status dot, `13px` tracked mono kicker, right-aligned `tabular-nums` live `readout`, and optional `999px` pill Reset button.
- **Interactive Controls:** Sliders/checkboxes use `accent-color: var(--accent)`, pill tabs highlight with `--accent` / `--accent-ink`, and focused controls show a `3px` `--focus-ring` halo.
- **4-Series Chart Palette:** Harmonized across both themes over `--belly-tint` tracks:
  - `--chart-1` (`.series-1`): **Pelagic Lagoon** (`#12787d` / `#48bdbc`)
  - `--chart-2` (`.series-2`): **Sun-Glint Amber** (`#c9851e` / `#e8b04b`)
  - `--chart-3` (`.series-3`): **Twilight Indigo** (`#4a54b8` / `#8f9af5`)
  - `--chart-4` (`.series-4`): **Orca Slate** (`#6b6b73` / `#8e8e98`)

---

## Zero-JS Editorial MDX Components

Import directly in `.mdx` (no `client:*` directive needed):

- **`<FieldNote tone="note" | "tip" | "warn" title="...">`** (`@/components/FieldNote.astro`) — Quiet inline callout (`--belly-tint`, `3px` left border, `16px` copy).
- **`<ReefSpotlight kicker="..." headline="..." supporting="..." />`** (`@/components/ReefSpotlight.astro`) — Signature Moalboal Reef sun-ray card for key learnings & pull quotes (**1–2 per post max**).
- **`<FullBleedPhoto src="..." alt="..." caption="..." credit="..." />`** (`@/components/FullBleedPhoto.astro`) — Edge-to-edge full-bleed photography (`100vw`, zero horizontal margins, `0px` corners, `14px` mono caption aligned to the `52rem` prose grid).

---

## Two-Tier Interactive Widget Architecture

### Tier 1 — Reusable Declarative MDX Primitives (80% of posts)
Import from `@widgets` directly in `.mdx` files and always pass `client:visible` plus a plain-text `fallbackSummary`:

1. **`<DecisionTree />`** — Branching Q&A tree with clickable breadcrumb trail, live step/result readout, and Lagoon-highlighted recommendation card.
   - Props: `title`, `subtitle?`, `fallbackSummary`, `startId`, `nodes` (`Record<string, DecisionQuestionNode | DecisionResultNode>`).
2. **`<ParamSimulator />`** — Declarative sliders with live computed metric cards and live primary readout (supports `linear`, `product`, and `ratio` formulas so all props stay 100% JSON-serializable).
   - Props: `title`, `subtitle?`, `fallbackSummary`, `inputs`, `metrics`.
3. **`<CompareView />`** — Tabbed comparison matrix with summary + Sun-Glint Amber aspect labels and live index readout.
   - Props: `title`, `subtitle?`, `fallbackSummary`, `options`, `defaultOptionId?`.
4. **`<Checklist />`** — Progress-tracked engineering checklist with live completion readout, optional `localStorage` persistence (`storageKey`), and Reset button.
   - Props: `title`, `subtitle?`, `fallbackSummary`, `storageKey?`, `items`.
5. **`<CodeDiff />`** — Interactive code diff viewer with Unified/Split layout toggle, multi-file tabs, Changes-only filter, and inline Sun-Glint Amber highlight notes (supports structured `hunks` or raw unified `patch` strings).
   - Props: `title`, `subtitle?`, `fallbackSummary`, `files`, `defaultFileId?`, `defaultMode?`.

> **Critical Astro Islands Rule:** Never pass JavaScript functions as props from `.mdx` into a `client:*` island. Astro serializes island props as JSON. If a widget needs custom logic or charting math, make it a **Tier 2** colocated component.

### Tier 2 — Colocated Custom Widgets (20% of posts)
For flagship project breakdowns that need custom charts, interactive diagrams, or mini-simulators:

1. Place the component beside the post: `src/content/posts/<slug>/MyCustomWidget.tsx`.
2. Wrap its UI in `<WidgetFrame kicker="Instrument · Tier 2 custom" title="..." readout="..." fallbackSummary="...">` from `@/components/widgets/WidgetFrame` so it automatically inherits Editorial Instrument styling, Pelagic Lagoon light/dark tokens, and `<noscript>` fallback.
3. Import and mount it in `index.mdx` with `<MyCustomWidget client:visible />`.
4. Verify strict TypeScript typing with `npm run check`.

---

## Pelagic Lagoon Token Quick Reference (`src/styles/tokens.css`)

Never hardcode `#000`, `#fff`, drop shadows, or light-only colors inside widgets. Always use canonical tokens:

| Token | Orca Classic (Light) | Night Orca (Dark) | Role |
| :--- | :--- | :--- | :--- |
| `--belly` | `#f7f7f5` | `#1c1e24` | Reading belly surface |
| `--belly-elev` | `#ffffff` | `#242730` | Editorial Instrument card & input surface |
| `--belly-tint` | `#efefe9` | `#16181d` | Instrument bar, callout fill, bar tracks, tab wells |
| `--rule-belly` | `#d9d9d6` | `#32353f` | `1px` crisp hairline borders |
| `--rule-strong` | `#0a0a0b` | `#f4f4f2` | `2px` section/list top borders |
| `--on-belly` / `--on-belly-muted` | `#0a0a0b` / `#5a5a60` | `#f4f4f2` / `#aaabb3` | Primary & secondary ink |
| `--accent` / `--accent-hover` | `#12787d` / `#0d5e63` | `#48bdbc` / `#66cfce` | Pelagic Lagoon interactive accent |
| `--accent-2` / `--accent-2-fill` | `#9e610c` / `#c9851e` | `#e8b04b` / `#e8b04b` | Sun-Glint Amber secondary accent |
| `--focus-ring` | `rgba(18, 120, 125, 0.28)` | `rgba(72, 189, 188, 0.34)` | `3px` focus halo |
| `--chart-1..4` | Lagoon / Amber / Indigo / Slate | Lagoon / Amber / Indigo / Slate | Harmonized 4-series widget charts |
| `--text-xs..base` | `13px / 14px / 16px / 18px` | `13px / 14px / 16px / 18px` | `+2px` typography scale |

---

## RSS & `<noscript>` Fallback Requirement

RSS readers and JavaScript-disabled browsers do not run Preact islands. Every interactive post MUST provide both:
1. `fallbackSummary` prop on every Tier 1 widget or `<WidgetFrame>` (rendered inside `<noscript>`).
2. `rssWidgetNotes` array in the post's frontmatter so RSS subscribers know what interactive tools await on the web version.
