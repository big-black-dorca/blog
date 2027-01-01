import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const posts = defineCollection({
  loader: glob({
    pattern: "**/[^_]*.{md,mdx}",
    base: "./src/content/posts",
  }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    authorship: z.enum(["ai-drafted", "co-authored", "human"]).default("co-authored"),
    authorshipNote: z.string().optional(),
    draft: z.boolean().default(false),
    featured: z.boolean().default(false),
    heroImage: z.string().optional(),
    heroImageAlt: z.string().optional(),
    rssWidgetNotes: z.array(z.string()).optional(),
    series: z.string().optional(),
    seriesTitle: z.string().optional(),
    seriesSeason: z.union([z.string(), z.number().int().positive()]).optional(),
    seriesOrder: z.number().int().positive().optional(),
    seriesHub: z.boolean().default(false),
    shoes: z.enum(["dancer", "engineer", "product-owner"]).optional(),
  }),
});

export const collections = { posts };
