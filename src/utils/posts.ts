import { execFileSync } from "node:child_process";
import { getCollection, type CollectionEntry } from "astro:content";

export type BlogPost = CollectionEntry<"posts">;

export function postSlug(post: BlogPost): string {
  return post.id.replace(/\/index$/, "");
}

export function postHref(post: BlogPost): string {
  return `/posts/${postSlug(post)}/`;
}

export function tagSlug(tag: string): string {
  return tag
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatDateLong(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

function utcDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

const gitLastModifiedCache = new Map<string, Date | null>();

function readGitLastModified(slug: string): Date | null {
  if (gitLastModifiedCache.has(slug)) {
    return gitLastModifiedCache.get(slug) ?? null;
  }

  let result: Date | null = null;
  try {
    const out = execFileSync(
      "git",
      ["log", "-1", "--format=%cI", "--", `src/content/posts/${slug}`],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
    ).trim();
    if (out) {
      const parsed = new Date(out);
      if (!Number.isNaN(parsed.valueOf())) {
        result = parsed;
      }
    }
  } catch {
    result = null;
  }

  gitLastModifiedCache.set(slug, result);
  return result;
}

export function getPostLastModified(post: BlogPost): Date | null {
  if (post.data.updatedDate) {
    return post.data.updatedDate;
  }

  const gitDate = readGitLastModified(postSlug(post));
  if (!gitDate) return null;

  return utcDayKey(gitDate) > utcDayKey(post.data.pubDate) ? gitDate : null;
}

export async function getPublishedPosts(): Promise<BlogPost[]> {
  // PREVIEW BRANCH ONLY: include draft posts so they render on the preview URL (revert before merging to main).
  const all = await getCollection("posts");
  return all.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export async function getRoutablePosts(): Promise<BlogPost[]> {
  // PREVIEW BRANCH ONLY: include draft posts so they render on the preview URL (revert before merging to main).
  const all = await getCollection("posts");
  return all.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export type ShoesRole = NonNullable<BlogPost["data"]["shoes"]>;

export function formatShoesLabel(shoes: ShoesRole): string {
  switch (shoes) {
    case "dancer":
      return "In the dancer’s shoes";
    case "engineer":
      return "In the engineer’s shoes";
    case "product-owner":
      return "In the product owner’s shoes";
  }
}

export interface SeriesContext {
  seriesId: string;
  seriesTitle: string;
  seriesName: string;
  seriesSeason: string | null;
  seriesAllLabel: string;
  hub: BlogPost | null;
  episodes: BlogPost[];
  prevEpisode: BlogPost | null;
  nextEpisode: BlogPost | null;
}

export function getSeriesContext(post: BlogPost, pool: BlogPost[]): SeriesContext | null {
  const seriesId = post.data.series;
  if (!seriesId) return null;

  const members = pool.filter((p) => p.data.series === seriesId);
  const hub = members.find((p) => p.data.seriesHub) ?? null;
  const episodes = members
    .filter((p) => typeof p.data.seriesOrder === "number")
    .sort((a, b) => (a.data.seriesOrder ?? 0) - (b.data.seriesOrder ?? 0));

  const seriesTitle =
    post.data.seriesTitle ?? hub?.data.seriesTitle ?? episodes[0]?.data.seriesTitle ?? seriesId;

  const rawSeason =
    post.data.seriesSeason ?? hub?.data.seriesSeason ?? episodes[0]?.data.seriesSeason;
  let seriesName = seriesTitle;
  let seriesSeason: string | null =
    typeof rawSeason === "number"
      ? `Season ${rawSeason}`
      : typeof rawSeason === "string" && rawSeason.trim().length > 0
        ? rawSeason.trim()
        : null;

  if (!seriesSeason && seriesTitle.includes("·")) {
    const [namePart, ...rest] = seriesTitle.split("·").map((s) => s.trim());
    if (namePart && rest.length > 0) {
      seriesName = namePart;
      seriesSeason = rest.join(" · ");
    }
  }

  const seriesAllLabel =
    post.data.seriesAllLabel ??
    hub?.data.seriesAllLabel ??
    episodes[0]?.data.seriesAllLabel ??
    "All episodes →";

  const idx = episodes.findIndex((p) => p.id === post.id);
  const prevEpisode = idx > 0 ? episodes[idx - 1] : null;
  const nextEpisode = idx >= 0 && idx < episodes.length - 1 ? episodes[idx + 1] : null;

  return {
    seriesId,
    seriesTitle,
    seriesName,
    seriesSeason,
    seriesAllLabel,
    hub,
    episodes,
    prevEpisode,
    nextEpisode,
  };
}

export function sortPostsForTag(posts: BlogPost[]): BlogPost[] {
  const hasSeriesMembers = posts.some(
    (p) => p.data.seriesHub || typeof p.data.seriesOrder === "number"
  );
  if (!hasSeriesMembers) return posts;

  return [...posts].sort((a, b) => {
    const rankA = a.data.seriesHub ? 0 : (a.data.seriesOrder ?? Number.MAX_SAFE_INTEGER);
    const rankB = b.data.seriesHub ? 0 : (b.data.seriesOrder ?? Number.MAX_SAFE_INTEGER);
    if (rankA !== rankB) return rankA - rankB;
    return b.data.pubDate.valueOf() - a.data.pubDate.valueOf();
  });
}
