import { getNewsList } from "@/lib/api";
import { buildGoogleNewsSitemap } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  let articles = [];
  try {
    const list = await getNewsList();
    articles = Array.isArray(list) ? list : [];
  } catch (error) {
    console.error(
      "Google News sitemap fetch failed:",
      error instanceof Error ? error.message : "unknown"
    );
  }

  const xml = buildGoogleNewsSitemap(articles, {
    siteUrl: SITE_URL,
    siteName: SITE_NAME,
  });

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=600",
    },
  });
}
