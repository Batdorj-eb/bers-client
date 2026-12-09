import { getNewsList } from "@/lib/api";
import { categories } from "@/lib/newsData";
import { author } from "@/lib/author";
import { buildSitemapEntries } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  let articles = [];
  try {
    const list = await getNewsList();
    articles = Array.isArray(list) ? list : [];
  } catch (error) {
    console.error(
      "Sitemap news fetch failed:",
      error instanceof Error ? error.message : "unknown"
    );
  }

  return buildSitemapEntries(articles, {
    siteUrl: SITE_URL,
    categories,
    authorPath: author.path,
  });
}
