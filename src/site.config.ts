export const SITE = {
  title: "Big Black Dorca Blog",
  shortTitle: "blog",
  tagline: "Engineering field notes on software architecture, DevOps, and AI-driven projects.",
  description:
    "Engineering field notes, architecture breakdowns, and project write-ups by Roger (Radj) at Big Black Dorca.",
  url: "https://blog.bigblackdorca.dev",
  mainSiteUrl: "https://bigblackdorca.dev",
  archiveUrl: "https://blog-archive.bigblackdorca.dev",
  repoUrl: "https://github.com/big-black-dorca/blog",
  author: "Roger (Radj)",
  email: "yo@bigblackdorca.dev",
} as const;

export const TAG_INTROS: Record<string, string> = {
  "build-my-dance":
    "One dancer, a team made only of AI agents, and an app for Casino, the Cuban dance many people call salsa cubana. These posts tell the story in order, including the parts that broke.",
};

/**
 * Giscus (GitHub Discussions) configuration for `big-black-dorca/blog`.
 */
export const GISCUS = {
  repo: "big-black-dorca/blog",
  repoId: "R_kgDOWkX23Q",
  category: "Blog Comments",
  categoryId: "DIC_kwDOWkX23c4DOt3C",
  mapping: "pathname",
  strict: "0",
  reactionsEnabled: "1",
  emitMetadata: "0",
  inputPosition: "top",
  lang: "en",
} as const;

export const isGiscusConfigured = Boolean(GISCUS.repoId && GISCUS.categoryId);
