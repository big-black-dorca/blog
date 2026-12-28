import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { SITE } from "@/site.config";
import { getPublishedPosts, postHref } from "@/utils/posts";

export async function GET(context: APIContext) {
  const posts = await getPublishedPosts();

  return rss({
    title: SITE.title,
    description: SITE.description,
    site: context.site ?? SITE.url,
    items: posts.map((post) => {
      const widgetSummary =
        post.data.rssWidgetNotes && post.data.rssWidgetNotes.length > 0
          ? `\n\nInteractive widgets in the web version:\n- ${post.data.rssWidgetNotes.join("\n- ")}`
          : "";
      return {
        title: post.data.title,
        description: `${post.data.description}${widgetSummary}`,
        pubDate: post.data.pubDate,
        link: postHref(post),
        categories: post.data.tags,
      };
    }),
  });
}
