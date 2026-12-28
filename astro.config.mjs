import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import preact from "@astrojs/preact";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://blog.bigblackdorca.dev",
  output: "static",
  trailingSlash: "always",
  integrations: [
    mdx(),
    preact({ compat: true }),
    sitemap(),
  ],
  markdown: {
    shikiConfig: {
      themes: {
        light: "github-dark-dimmed",
        dark: "github-dark-dimmed",
      },
      wrap: true,
    },
  },
});
