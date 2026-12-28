# Big Black Dorca Blog (`blog.bigblackdorca.dev`)

Interactive engineering blog for **Big Black Dorca**, built with **Astro 7 + MDX + Preact** islands and deployed to **Cloudflare Workers with Static Assets**.

- **Main site:** `https://bigblackdorca.dev` (`big-black-dorca/bbd`)
- **Frozen archive (2013–2017):** `https://blog-archive.bigblackdorca.dev` (`radj/blog`)

## Local Development

Requires **Node.js 22+**.

```bash
npm install
npm run dev      # Local dev server at http://localhost:4321
npm run build    # Runs astro check + astro build -> dist/
npm run preview  # Preview the static production build locally
```

## Authoring Posts & Widgets

- Read [`STYLE_GUIDE.md`](./STYLE_GUIDE.md) for voice, frontmatter schema, and authorship colophon conventions.
- Read [`WIDGETS.md`](./WIDGETS.md) for Tier 1 reusable MDX primitives and Tier 2 colocated Preact components.
- Posts live in `src/content/posts/<slug>/index.mdx`.

## Enabling Giscus Comments

1. Enable **GitHub Discussions** in `big-black-dorca/blog` Settings and create a `Blog Comments` category.
2. Install the [Giscus GitHub App](https://github.com/apps/giscus) on `big-black-dorca/blog`.
3. Visit [giscus.app](https://giscus.app), generate `data-repo-id` and `data-category-id`, and paste them into `src/site.config.ts`.

## Deployment (Cloudflare Workers Static Assets)

Deploys run via [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml):
- Pushes to `main` deploy production via `wrangler deploy`.
- Pull requests upload isolated preview versions via `wrangler versions upload --preview-alias pr-<number>`.

Required GitHub repository secrets (never commit IDs or tokens into `wrangler.jsonc` or workflows):
- `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit permission)
- `CLOUDFLARE_ACCOUNT_ID`
