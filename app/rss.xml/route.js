import { getNewsList } from "../../lib/api.js";
import { buildRssDocument } from "../../lib/rss.js";

export const revalidate = 600;

export async function GET() {
  let news = [];
  try {
    const list = await getNewsList({ limit: 15, revalidate: 600 });
    news = Array.isArray(list) ? list : [];
  } catch (error) {
    console.error(
      "RSS news fetch failed:",
      error instanceof Error ? error.message : "unknown"
    );
  }

  return new Response(buildRssDocument(news), {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
    },
  });
}
