---
name: draft-post
description: Draft a new interactive MDX blog post for blog.bigblackdorca.dev grounded in real repo artifacts, following the Pelagic Lagoon design system (STYLE_GUIDE.md & WIDGETS.md), and previewing locally before shipping.
---

# Draft a Big Black Dorca Blog Post

Use this workflow whenever Roger asks to draft or update a post for `blog.bigblackdorca.dev`.

## Step 1: Gather Grounding Artifacts
1. Read `STYLE_GUIDE.md` and `WIDGETS.md` in the `blog/` repo root.
2. Collect real source material from Roger's prompt or target repo (commits, diffs, architecture docs, benchmarks, photos with GPS EXIF stripped, or raw notes). Never invent fake benchmarks or unverified numbers.
3. Confirm the post slug (`src/content/posts/<slug>/index.mdx`), tags, and honest `authorship` value (`ai-drafted`, `co-authored`, or `human`). Keep unfinished private scratchpads in `_drafts/` (gitignored).

## Step 2: Plan Callouts, Photography & Interactivity
- Use `<FieldNote />` for quiet inline notes/tips, and limit `<ReefSpotlight />` to **1–2 per post max** for high-impact learnings or pull quotes.
- Use `<FullBleedPhoto />` (`64rem` breakout, `3px` corners) for featured photography with concise `14px` mono captions.
- Only add interactive widgets where manipulating inputs, stepping through branches, or comparing tabs clarifies better than static prose.
- Prefer **Tier 1** Editorial Instrument primitives (`DecisionTree`, `ParamSimulator`, `CompareView`, `Checklist`) imported from `@widgets` with `client:visible` and strictly JSON-serializable props.
- For custom visualizations or complex stateful demos, build a **Tier 2** colocated `.tsx` component wrapped in `<WidgetFrame>` using `tokens.css` variables (`--chart-1..4`, zero drop shadows).
- Write a plain-text `fallbackSummary` for every widget and list concise `rssWidgetNotes` in frontmatter.

## Step 3: Draft & Verify Locally
1. Create `src/content/posts/<slug>/index.mdx` (and any Tier 2 `.tsx` files).
2. Run `npm run build` (`astro check && astro build`) to validate Zod frontmatter, TypeScript types, and static build output.
3. Start `npm run dev` (outside the sandbox when Roger wants to inspect in his browser) and ask Roger to review both **Orca Classic** (light, `#f7f7f5` belly) and **Night Orca** (dark, `#1c1e24` belly) themes plus mobile layout before committing or pushing to `main`.
