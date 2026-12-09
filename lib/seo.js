import { categories, getCategoryBySlug } from "./newsData.js";
import {
  articleDateKey,
  calendarDateInTimeZone,
  shiftCalendarDate,
} from "./homeNews.js";
import { isDraftArticle } from "./newsVisibility.js";
import { isScheduled } from "./schedule.js";

export const HOME_TITLE =
  "Bers.mn (Бэрс) – Америк дахь монголчуудын мэдээ | Mongolian news USA";
export const TITLE_TEMPLATE = "%s | Bers.mn – Бэрс мэдээ";
export const SITE_DESCRIPTION =
  "Bers.mn (Бэрс) — Америк дахь монголчуудын мэдээ. Mongolian news for Mongolians in the USA.";

export const ALTERNATE_NAMES = ["Бэрс", "Bers", "Bers News", "Бэрс мэдээ"];

/** Always included on an article. Kept short so the list stays natural. */
export const BASE_KEYWORDS = ["мэдээ", "Америк", "USA", "Mongolian news"];

export const HOME_KEYWORDS = [
  "Bers.mn",
  "Бэрс",
  "Бэрс мэдээ",
  "мэдээ",
  "Америк",
  "АНУ",
  "Америк дахь монголчууд",
  "USA",
  "Mongolia",
  "Mongolian news",
];

export const MAX_KEYWORDS = 10;
export const MAX_VISIBLE_TAGS = 8;
const DESCRIPTION_LIMIT = 180;
const KEYWORD_LIMIT = 80;
export const NEWS_SITEMAP_WINDOW_MS = 48 * 60 * 60 * 1000;

const CATEGORY_COPY = {
  "law-policy":
    "АНУ-ын цагаачлал, виз, green card, иргэншил, ICE болон immigration law & policy. Америк дахь монголчуудын хуулийн мэдээ — Bers.mn (Бэрс).",
  entrepreneurship:
    "АНУ-д бизнес, LLC, EIN, татвар, зээл, ажлын байр. Entrepreneurship and jobs for Mongolians in the USA — Bers.mn (Бэрс).",
  education:
    "АНУ-ын их сургууль, тэтгэлэг, F-1, OPT, сургалтын зээл. Higher education for Mongolians in America — Bers.mn (Бэрс).",
  health:
    "АНУ-ын эрүүл мэндийн даатгал, эмнэлэг, яаралтай тусламж. Health insurance and care for Mongolians in the USA — Bers.mn (Бэрс).",
  community:
    "Америк дахь монголчуудын нийгэм, хот, муж, арга хэмжээ. Community news from US cities — Bers.mn (Бэрс).",
  "homeland-world":
    "Монгол ба дэлхийн онцлох мэдээ. Mongolia and world news for Mongolians in the USA — Bers.mn (Бэрс).",
};

/**
 * City and state names the API does not store. A place is used only when the
 * article title, summary, or opening paragraph actually says it.
 */
const PLACES = [
  { label: "New York", aliases: ["new york city", "new york", "нью-йорк", "нью йорк", "nyc"] },
  { label: "Los Angeles", aliases: ["los angeles", "лос анжелес", "лос-анжелес"] },
  { label: "San Francisco", aliases: ["san francisco", "сан франциско", "сан-франциско"] },
  { label: "Chicago", aliases: ["chicago", "чикаго"] },
  { label: "Denver", aliases: ["denver", "денвер"] },
  { label: "Seattle", aliases: ["seattle", "сиэтл", "сиетл"] },
  { label: "Houston", aliases: ["houston", "хьюстон"] },
  { label: "Dallas", aliases: ["dallas", "даллас"] },
  { label: "Washington", aliases: ["washington, d.c.", "washington dc", "washington", "вашингтон"] },
  { label: "Boston", aliases: ["boston", "бостон"] },
  { label: "Philadelphia", aliases: ["philadelphia", "филадельфи"] },
  { label: "Atlanta", aliases: ["atlanta", "атланта"] },
  { label: "Phoenix", aliases: ["phoenix", "феникс"] },
  { label: "Portland", aliases: ["portland", "портланд"] },
  { label: "San Diego", aliases: ["san diego", "сан диего"] },
  { label: "Las Vegas", aliases: ["las vegas", "лас вегас"] },
  { label: "Salt Lake City", aliases: ["salt lake city", "salt lake", "солт лейк"] },
  { label: "Arlington", aliases: ["arlington", "арлингтон"] },
  { label: "Aurora", aliases: ["aurora", "аврора"] },
  { label: "Annandale", aliases: ["annandale", "аннандейл"] },
  { label: "Oakland", aliases: ["oakland", "окленд"] },
  { label: "Minneapolis", aliases: ["minneapolis", "миннеаполис"] },
  { label: "Miami", aliases: ["miami", "майами"] },
  { label: "California", aliases: ["california", "калифорни"] },
  { label: "Texas", aliases: ["texas", "тексас"] },
  { label: "Colorado", aliases: ["colorado", "колорадо"] },
  { label: "Virginia", aliases: ["virginia", "виржиниа", "виржини"] },
  { label: "Illinois", aliases: ["illinois", "иллинойс"] },
  { label: "Maryland", aliases: ["maryland", "мэрилэнд"] },
  { label: "Massachusetts", aliases: ["massachusetts", "массачусетс"] },
  { label: "Ulaanbaatar", aliases: ["ulaanbaatar", "ulan bator", "улаанбаатар"] },
  { label: "Mongolia", aliases: ["mongolia", "монгол улс"] },
];

function cleanText(value) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

function asKeyword(value) {
  const text = cleanText(value);
  if (!text || text.length > KEYWORD_LIMIT) return "";
  return text;
}

function isWordChar(char) {
  return Boolean(char) && /[\p{L}\p{N}]/u.test(char);
}

function includesTerm(haystack, term) {
  const source = String(haystack || "").toLowerCase();
  const needle = String(term || "").toLowerCase();
  if (!source || !needle) return false;
  let from = 0;
  while (from < source.length) {
    const index = source.indexOf(needle, from);
    if (index === -1) return false;
    const before = index === 0 ? "" : source[index - 1];
    const after = source[index + needle.length] || "";
    if (!isWordChar(before) && !isWordChar(after)) return true;
    from = index + needle.length;
  }
  return false;
}

function hasTimeComponent(value) {
  return (
    /[T\s]\d{1,2}:\d{2}/.test(value) ||
    /[zZ]$/.test(value) ||
    /[+-]\d{2}:?\d{2}$/.test(value)
  );
}

function isBoilerplate(text) {
  return /^(эх\s+сурвалж|зураг)(?=$|[\s:;,.])/i.test(text);
}

function clip(text, max) {
  const value = cleanText(text);
  if (!value || value.length <= max) return value;
  const slice = value.slice(0, max);
  const sentence = Math.max(
    slice.lastIndexOf(". "),
    slice.lastIndexOf("? "),
    slice.lastIndexOf("! ")
  );
  if (sentence >= 60) return slice.slice(0, sentence + 1).trim();
  const space = slice.lastIndexOf(" ");
  const cut = space >= 60 ? slice.slice(0, space) : slice;
  return `${cut.trim()}…`;
}

function listField(value) {
  if (Array.isArray(value)) return value.flatMap(listField);
  if (typeof value === "string") {
    return value
      .split(/[,;|]/)
      .map((part) => part.trim())
      .filter(Boolean);
  }
  if (value && typeof value === "object") {
    return listField(value.name || value.label || value.title || "");
  }
  return [];
}

export function resolveCategory(news) {
  if (!news || typeof news !== "object") return null;
  return (
    getCategoryBySlug(news.categorySlug) ||
    categories.find((item) => item.name === news.category) ||
    null
  );
}

function categoryHrefForLabel(label) {
  const text = cleanText(label).toLowerCase();
  if (!text) return null;
  const match = categories.find(
    (item) =>
      item.slug.toLowerCase() === text ||
      item.name.toLowerCase() === text ||
      item.english.toLowerCase() === text
  );
  return match ? `/category/${match.slug}` : null;
}

/** Tags, city, and state are optional. The live API does not send them yet. */
export function articleTopicFields(news) {
  if (!news || typeof news !== "object") return [];
  return [
    ...listField(news.tags),
    ...listField(news.keywords),
    ...listField(news.city),
    ...listField(news.state),
    ...listField(news.location),
  ];
}

export function placeHaystack(news) {
  const firstParagraph =
    String(news?.content || "")
      .split("\n")
      .map((line) => line.trim())
      .find((line) => line && !isBoilerplate(line)) || "";
  return [news?.title, news?.summary, firstParagraph].filter(Boolean).join("\n");
}

export function detectPlaces(text) {
  const found = [];
  for (const place of PLACES) {
    const aliases = [...place.aliases].sort((a, b) => b.length - a.length);
    if (aliases.some((alias) => includesTerm(text, alias))) found.push(place.label);
  }
  return found;
}

export function articlePublishedRaw(news) {
  return news?.date || news?.publishedAt || news?.published_at || "";
}

export function articleLastModified(news) {
  return (
    news?.dateModified ||
    news?.updatedAt ||
    news?.updated_at ||
    news?.modifiedAt ||
    articlePublishedRaw(news) ||
    ""
  );
}

export function publicationDateValue(value) {
  const raw = cleanText(value);
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  if (!hasTimeComponent(raw)) {
    return articleDateKey(raw) || "";
  }
  const parsed = Date.parse(raw);
  if (!Number.isFinite(parsed)) return articleDateKey(raw) || "";
  return new Date(parsed).toISOString();
}

/**
 * Google News wants articles from the last two days.
 * A calendar date (what the API stores) counts for today and yesterday in
 * America/Denver. A full timestamp uses a strict 48 hour window.
 */
export function isWithinGoogleNewsWindow(value, now = new Date()) {
  const raw = cleanText(value);
  if (!raw) return false;
  const current = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(current.getTime())) return false;

  if (hasTimeComponent(raw)) {
    const parsed = Date.parse(raw);
    if (!Number.isFinite(parsed)) return false;
    const age = current.getTime() - parsed;
    return age >= -60 * 60 * 1000 && age <= NEWS_SITEMAP_WINDOW_MS;
  }

  const key = articleDateKey(raw);
  if (!key) return false;
  const today = calendarDateInTimeZone(current);
  const yesterday = shiftCalendarDate(today, -1);
  return key === today || key === yesterday;
}

export function articleDescription(news, fallback = "") {
  const summary = cleanText(news?.summary);
  if (summary) return clip(summary, DESCRIPTION_LIMIT) || fallback;
  const paragraphs = String(news?.content || "")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !isBoilerplate(line));
  return clip(paragraphs.slice(0, 2).join(" "), DESCRIPTION_LIMIT) || fallback;
}

export function articleKeywords(news) {
  const specific = [];
  const add = (value) => {
    const text = asKeyword(value);
    if (!text) return;
    if (specific.some((item) => item.toLowerCase() === text.toLowerCase())) return;
    specific.push(text);
  };

  const category = resolveCategory(news);
  add(category?.name || news?.category);
  add(category?.english || news?.categoryEnglish);
  for (const topic of articleTopicFields(news)) add(topic);
  for (const place of detectPlaces(placeHaystack(news))) add(place);

  const base = BASE_KEYWORDS.filter(
    (item) => !specific.some((have) => have.toLowerCase() === item.toLowerCase())
  );
  const room = Math.max(0, MAX_KEYWORDS - base.length);
  return [...specific.slice(0, room), ...base];
}

export function articleTags(news) {
  const tags = [];
  const add = (label, href = null) => {
    const text = asKeyword(label);
    if (!text) return;
    if (tags.some((tag) => tag.label.toLowerCase() === text.toLowerCase())) return;
    tags.push({ label: text, href });
  };

  const category = resolveCategory(news);
  if (category) {
    const href = `/category/${category.slug}`;
    add(category.name, href);
    add(category.english, href);
  } else {
    add(news?.category, null);
    add(news?.categoryEnglish, null);
  }

  for (const topic of articleTopicFields(news)) {
    add(topic, categoryHrefForLabel(topic));
  }
  for (const place of detectPlaces(placeHaystack(news))) add(place, null);

  return tags.slice(0, MAX_VISIBLE_TAGS);
}

export function categoryDocumentTitle(category) {
  if (!category?.name) return "Ангилал";
  const english = cleanText(category.english);
  return english ? `${category.name} (${english})` : category.name;
}

export function categoryMetaDescription(category) {
  const custom = CATEGORY_COPY[category?.slug];
  if (custom) return custom;
  const name = category?.name || "Ангилал";
  return `${name} — Америк дахь монголчуудын мэдээ. Mongolian news USA — Bers.mn (Бэрс).`;
}

export function categoryKeywords(category) {
  return articleKeywords({
    category: category?.name,
    categorySlug: category?.slug,
    categoryEnglish: category?.english,
    title: "",
    summary: "",
  });
}

export function googleSiteVerification(env = process.env) {
  // Direct member access so Next.js can inline NEXT_PUBLIC_ at build time.
  const raw =
    env === process.env
      ? process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
      : env?.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
  const value = String(raw ?? "").trim();
  return value || null;
}

export function jsonLdString(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildSiteGraph({
  siteUrl,
  siteName = "Bers.mn",
  description,
  facebookUrl,
  logoUrl,
  email = "bersmn@gmail.com",
  telephone = "+1-720-257-2799",
}) {
  const orgId = `${siteUrl}/#organization`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["NewsMediaOrganization", "Organization"],
        "@id": orgId,
        name: siteName,
        alternateName: ALTERNATE_NAMES,
        url: siteUrl,
        description,
        email,
        telephone,
        logo: {
          "@type": "ImageObject",
          url: logoUrl,
          width: 280,
          height: 64,
        },
        address: {
          "@type": "PostalAddress",
          addressLocality: "Denver",
          addressRegion: "CO",
          addressCountry: "US",
        },
        sameAs: facebookUrl ? [facebookUrl] : [],
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: siteName,
        alternateName: ALTERNATE_NAMES,
        description,
        inLanguage: "mn",
        publisher: { "@id": orgId },
      },
    ],
  };
}

export function buildArticleStructuredData(news, options) {
  const {
    canonicalUrl,
    imageUrl,
    siteUrl,
    siteName = "Bers.mn",
    logoUrl,
    authorName,
    authorUrl,
  } = options;
  const description = options.description || articleDescription(news);
  const keywords = options.keywords || articleKeywords(news);
  const published = publicationDateValue(articlePublishedRaw(news));
  const modified = publicationDateValue(articleLastModified(news)) || published;
  const category = resolveCategory(news);
  const section = cleanText(category?.name || news?.category);

  const article = {
    "@type": "NewsArticle",
    "@id": `${canonicalUrl}#article`,
    mainEntityOfPage: canonicalUrl,
    headline: cleanText(news?.title),
    description,
    inLanguage: "mn",
    author: {
      "@type": "Person",
      name: authorName,
      url: authorUrl,
    },
    publisher: {
      "@type": "NewsMediaOrganization",
      name: siteName,
      url: siteUrl,
      logo: {
        "@type": "ImageObject",
        url: logoUrl,
        width: 280,
        height: 64,
      },
    },
  };
  if (imageUrl) article.image = [imageUrl];
  if (published) article.datePublished = published;
  if (modified) article.dateModified = modified;
  if (section) article.articleSection = section;
  if (keywords.length) article.keywords = keywords.join(", ");

  const crumbs = [{ name: "Нүүр", item: siteUrl }];
  if (category) {
    crumbs.push({
      name: category.name,
      item: `${siteUrl}/category/${category.slug}`,
    });
  } else if (section) {
    crumbs.push({ name: section });
  }
  crumbs.push({ name: cleanText(news?.title), item: canonicalUrl });

  return {
    "@context": "https://schema.org",
    "@graph": [
      article,
      {
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
        itemListElement: crumbs.map((crumb, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: crumb.name,
          ...(crumb.item ? { item: crumb.item } : {}),
        })),
      },
    ],
  };
}

function lastMod(news) {
  return publicationDateValue(articleLastModified(news)) || undefined;
}

function maxLastMod(items) {
  let bestKey = "";
  let bestValue = "";
  for (const item of items) {
    const value = lastMod(item);
    if (!value) continue;
    const key = articleDateKey(value) || value;
    if (key > bestKey) {
      bestKey = key;
      bestValue = value;
    }
  }
  return bestValue || undefined;
}

export function publicGuideAndStatePaths(states) {
  const slugs = (Array.isArray(states) ? states : [])
    .map((place) => cleanText(place?.slug))
    .filter(Boolean);
  return ["/guide", "/state", ...slugs.map((slug) => `/state/${slug}`)];
}

export function buildSitemapEntries(
  articles,
  {
    siteUrl,
    categories: categoryList = categories,
    authorPath = "/authors/rey",
    staticPaths = [],
  } = {}
) {
  const published = (Array.isArray(articles) ? articles : []).filter(
    (item) =>
      item?.slug && cleanText(item.title) && !isDraftArticle(item) && !isScheduled(item)
  );
  const newest = maxLastMod(published);
  const entries = [{ url: siteUrl, ...(newest ? { lastModified: newest } : {}) }];

  const authorEntry = { url: `${siteUrl}${authorPath}` };
  if (newest) authorEntry.lastModified = newest;
  entries.push(authorEntry);

  for (const category of categoryList) {
    const inCategory = published.filter(
      (item) => item.categorySlug === category.slug || item.category === category.name
    );
    const entry = { url: `${siteUrl}/category/${category.slug}` };
    const lastModified = maxLastMod(inCategory);
    if (lastModified) entry.lastModified = lastModified;
    entries.push(entry);
  }

  for (const path of staticPaths) {
    const normalized = String(path || "").trim();
    if (!normalized.startsWith("/")) continue;
    const entry = { url: `${siteUrl}${normalized}` };
    if (newest) entry.lastModified = newest;
    entries.push(entry);
  }

  for (const item of published) {
    const entry = {
      url: `${siteUrl}/news/${encodeURIComponent(String(item.slug))}`,
    };
    const lastModified = lastMod(item);
    if (lastModified) entry.lastModified = lastModified;
    entries.push(entry);
  }

  return entries;
}

function escapeXml(value) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildGoogleNewsSitemap(
  articles,
  { siteUrl, siteName = "Bers.mn", now = new Date() } = {}
) {
  const items = (Array.isArray(articles) ? articles : []).filter((item) => {
    if (!item?.slug || !cleanText(item.title) || isDraftArticle(item) || isScheduled(item)) {
      return false;
    }
    return isWithinGoogleNewsWindow(articlePublishedRaw(item), now);
  });

  const urls = items.map((item) => {
    const loc = `${siteUrl}/news/${encodeURIComponent(String(item.slug))}`;
    const keywords = articleKeywords(item).join(", ");
    const published = publicationDateValue(articlePublishedRaw(item));
    return [
      "<url>",
      `<loc>${escapeXml(loc)}</loc>`,
      "<news:news>",
      "<news:publication>",
      `<news:name>${escapeXml(siteName)}</news:name>`,
      "<news:language>mn</news:language>",
      "</news:publication>",
      `<news:publication_date>${escapeXml(published)}</news:publication_date>`,
      `<news:title>${escapeXml(item.title)}</news:title>`,
      keywords ? `<news:keywords>${escapeXml(keywords)}</news:keywords>` : "",
      "</news:news>",
      "</url>",
    ].join("");
  });

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">`,
    urls.join(""),
    `</urlset>`,
  ].join("");
}

export function robotsConfig(siteUrl) {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/"],
    },
    sitemap: [`${siteUrl}/sitemap.xml`, `${siteUrl}/news-sitemap.xml`],
  };
}
