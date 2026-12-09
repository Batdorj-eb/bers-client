import { isDraftArticle } from "./newsVisibility.js";

function sameCategory(item, current) {
  if (!item || !current) return false;
  if (current.categorySlug && item.categorySlug) {
    return item.categorySlug === current.categorySlug;
  }
  if (current.category && item.category) return item.category === current.category;
  return false;
}

/**
 * Up to `limit` articles for "Холбоотой мэдээ".
 * Same category first, then the rest of the pool (latest, when the caller
 * passes the newest list). The current article and drafts are left out.
 */
export function selectRelatedArticles(articles, current, { limit = 4 } = {}) {
  const currentSlug = current?.slug;
  const seen = new Set();
  const items = [];

  for (const item of Array.isArray(articles) ? articles : []) {
    if (!item?.slug || item.slug === currentSlug || seen.has(item.slug)) continue;
    if (isDraftArticle(item)) continue;
    seen.add(item.slug);
    items.push(item);
  }

  const same = items.filter((item) => sameCategory(item, current));
  const rest = items.filter((item) => !sameCategory(item, current));
  return [...same, ...rest].slice(0, Math.max(0, limit));
}
