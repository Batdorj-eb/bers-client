export const CATEGORY_PAGE_SIZE = 20;

function pageCount(total, pageSize) {
  const count = Number.isFinite(total) ? Math.max(0, Math.floor(total)) : 0;
  return Math.max(1, Math.ceil(count / pageSize));
}

/**
 * Reads `?page=`. Missing means page 1. Anything that is not a positive
 * integer is invalid and falls back to page 1.
 */
export function parsePageQuery(value) {
  if (Array.isArray(value)) return { page: 1, status: "invalid" };
  if (value == null) return { page: 1, status: "default" };

  const text = String(value).trim();
  if (!/^[1-9]\d*$/.test(text)) return { page: 1, status: "invalid" };

  const page = Number(text);
  if (!Number.isSafeInteger(page) || String(page) !== text) {
    return { page: 1, status: "invalid" };
  }
  return { page, status: "valid" };
}

export function resolveCategoryPage(
  value,
  total,
  pageSize = CATEGORY_PAGE_SIZE
) {
  const pages = pageCount(total, pageSize);
  const parsed = parsePageQuery(value);
  if (parsed.status !== "valid") {
    return { page: 1, pages, status: parsed.status };
  }
  if (parsed.page > pages) {
    return { page: pages, pages, status: "out-of-range" };
  }
  return { page: parsed.page, pages, status: "valid" };
}

export function articlesForPage(items, page, pageSize = CATEGORY_PAGE_SIZE) {
  const list = Array.isArray(items) ? items : [];
  const current = Number.isInteger(page) && page > 0 ? page : 1;
  const start = (current - 1) * pageSize;
  return list.slice(start, start + pageSize);
}

export function categoryPageHref(slug, page) {
  const base = `/category/${slug}`;
  if (!page || page <= 1) return base;
  return `${base}?page=${page}`;
}

function isCanonicalPageQuery(value, page) {
  if (Array.isArray(value)) return false;
  if (value == null) return page === 1;
  const text = String(value).trim();
  if (text === "" || page <= 1) return false;
  return text === String(page);
}

/** Canonical path when the query is missing, invalid, or outside the range. */
export function categoryPageRedirect(
  slug,
  value,
  total,
  pageSize = CATEGORY_PAGE_SIZE
) {
  const resolved = resolveCategoryPage(value, total, pageSize);
  if (isCanonicalPageQuery(value, resolved.page)) return null;
  return categoryPageHref(slug, resolved.page);
}

/**
 * Page numbers with ellipsis. A gap of one page is filled in so the list
 * never shows "1 … 3" when 2 would fit.
 */
export function paginationItems(page, pageCountValue, siblingCount = 1) {
  const last = Math.max(1, Math.floor(pageCountValue) || 1);
  const current = Math.min(Math.max(Math.floor(page) || 1, 1), last);
  const siblings = Math.max(0, siblingCount);
  // Five numbers fit a 390px row; seven fit once the labels have room.
  const showEveryPage = siblings === 0 ? 5 : 7;
  if (last <= showEveryPage) {
    return Array.from({ length: last }, (_, index) => index + 1);
  }
  const included = new Set([1, last, current]);

  for (let offset = 1; offset <= siblings; offset += 1) {
    if (current - offset >= 1) included.add(current - offset);
    if (current + offset <= last) included.add(current + offset);
  }

  const sorted = [...included].sort((a, b) => a - b);
  const items = [];
  for (let index = 0; index < sorted.length; index += 1) {
    const value = sorted[index];
    if (index > 0) {
      const gap = value - sorted[index - 1];
      if (gap === 2) items.push(sorted[index - 1] + 1);
      else if (gap > 2) items.push("ellipsis");
    }
    items.push(value);
  }
  return items;
}
