import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { author } from "./author.js";
import { categories } from "./newsData.js";
import {
  ALTERNATE_NAMES,
  articleDescription,
  articleKeywords,
  articleTags,
  BASE_KEYWORDS,
  buildArticleStructuredData,
  buildGoogleNewsSitemap,
  buildSiteGraph,
  buildSitemapEntries,
  publicGuideAndStatePaths,
  categoryDocumentTitle,
  categoryKeywords,
  categoryMetaDescription,
  googleSiteVerification,
  HOME_KEYWORDS,
  HOME_TITLE,
  isWithinGoogleNewsWindow,
  jsonLdString,
  MAX_KEYWORDS,
  robotsConfig,
  TITLE_TEMPLATE,
} from "./seo.js";
import { FACEBOOK_PAGE_URL, LOGO_URL, SITE_URL } from "./site.js";

const NOW = new Date("2026-12-09T18:00:00Z");

const nyc = {
  slug: "nyc-moia-tsagaachlalyn-huuliin-utas-doloo-honog",
  title: "New York цагаачдад зориулсан үнэгүй хуулийн утсаа өдөр бүр ажиллуулна",
  summary:
    "New York City-ийн Цагаачдын асуудал эрхэлсэн алба (MOIA) цагаачлалын хуулийн үнэгүй тусламжийн утсаа долоо хоногийн долоон өдөр ажиллуулж эхэлжээ. Хүмүүс 1-800-354-0365 дугаарт эсвэл 311-д залгаж, статусаас үл хамааран нууцлалтай зөвлөгөө авах боломжтой.",
  content:
    "New York City-ийн Цагаачдын асуудал эрхэлсэн алба ажиллах цагаа уртасгажээ.\n\nЭх сурвалж: NYC MOIA",
  date: "2026-12-09",
  category: "Цагаачлал & Хууль, бодлого",
  categorySlug: "law-policy",
  categoryEnglish: "Law & Policy",
  image: "http://bers.mn/uploads/cover.jpg",
};

function parseXml(xml) {
  const script = `
import json, sys, xml.etree.ElementTree as ET
root = ET.fromstring(sys.stdin.read())
SM = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
NEWS = "{http://www.google.com/schemas/sitemap-news/0.9}"
urls = []
for url in root.findall(f"{SM}url"):
    news = url.find(f"{NEWS}news")
    pub = news.find(f"{NEWS}publication") if news is not None else None
    urls.append({
        "loc": url.findtext(f"{SM}loc") or "",
        "name": pub.findtext(f"{NEWS}name") if pub is not None else "",
        "language": pub.findtext(f"{NEWS}language") if pub is not None else "",
        "date": news.findtext(f"{NEWS}publication_date") if news is not None else "",
        "title": news.findtext(f"{NEWS}title") if news is not None else "",
    })
print(json.dumps({"tag": root.tag, "urls": urls}))
`;
  const result = spawnSync("python3", ["-c", script], { input: xml, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test("homepage title names Bers.mn and Бэрс without a second suffix", () => {
  assert.equal(
    HOME_TITLE,
    "Bers.mn (Бэрс) – Америк дахь монголчуудын мэдээ | Mongolian news USA"
  );
  assert.equal(TITLE_TEMPLATE, "%s | Bers.mn – Бэрс мэдээ");
  assert.equal(HOME_KEYWORDS.length, MAX_KEYWORDS);
  assert.ok(HOME_KEYWORDS.includes("Бэрс мэдээ"));
  assert.ok(HOME_KEYWORDS.includes("Америк дахь монголчууд"));
});

test("article keywords stay within 10 and keep the base set", () => {
  const keywords = articleKeywords(nyc);
  assert.ok(keywords.length <= MAX_KEYWORDS);
  assert.ok(keywords.length >= BASE_KEYWORDS.length);
  for (const word of BASE_KEYWORDS) assert.ok(keywords.includes(word));
  assert.ok(keywords.includes("Цагаачлал & Хууль, бодлого"));
  assert.ok(keywords.includes("Law & Policy"));
  assert.ok(keywords.includes("New York"));
  assert.equal(keywords.filter((word) => word === "New York").length, 1);
  assert.equal(keywords.includes("New York City"), false);
});

test("reads tags, city, and state when the API sends them", () => {
  const keywords = articleKeywords({
    title: "Денвер дэх монголчууд",
    summary: "Colorado мужийн Aurora хотод.",
    category: "Нийгэм & Хамт олон",
    categorySlug: "community",
    categoryEnglish: "Community/Society",
    tags: ["Aurora", "нийгэм"],
    city: "Denver",
    state: "Colorado",
    date: "2026-12-09",
  });
  assert.ok(keywords.length <= MAX_KEYWORDS);
  assert.ok(keywords.includes("Denver"));
  assert.ok(keywords.includes("Colorado"));
  assert.ok(keywords.includes("Aurora"));
  assert.ok(keywords.includes("нийгэм"));
  for (const word of BASE_KEYWORDS) assert.ok(keywords.includes(word));
});

test("visible tags link to category pages and leave unknown places as text", () => {
  const tags = articleTags(nyc);
  const category = tags.find((tag) => tag.label === "Цагаачлал & Хууль, бодлого");
  const english = tags.find((tag) => tag.label === "Law & Policy");
  const place = tags.find((tag) => tag.label === "New York");
  assert.equal(category.href, "/category/law-policy");
  assert.equal(english.href, "/category/law-policy");
  assert.equal(place.href, null);
  assert.equal(tags.some((tag) => tag.label === "мэдээ"), false);
  assert.ok(tags.length <= 8);
});

test("description uses the summary, then the opening sentences, and skips the source line", () => {
  const fromSummary = articleDescription(nyc, "fallback");
  assert.match(fromSummary, /^New York City/);
  assert.ok(fromSummary.length <= 181);
  assert.equal(fromSummary.includes("Эх сурвалж"), false);

  const fromBody = articleDescription(
    {
      title: "Гарчиг",
      summary: "",
      content: "Эхний өгүүлбэр энд байна. Хоёр дахь өгүүлбэр.\n\nЭх сурвалж: Example",
    },
    "fallback"
  );
  assert.match(fromBody, /Эхний өгүүлбэр/);
  assert.equal(fromBody.includes("Эх сурвалж"), false);

  assert.equal(articleDescription({ title: "x" }, "fallback"), "fallback");
});

test("category titles and descriptions are unique and carry an English hint", () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const category of categories) {
    const title = categoryDocumentTitle(category);
    const description = categoryMetaDescription(category);
    assert.match(title, new RegExp(category.english.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.match(description, /Bers\.mn \(Бэрс\)/);
    assert.equal(titles.has(title), false);
    assert.equal(descriptions.has(description), false);
    titles.add(title);
    descriptions.add(description);
    assert.ok(categoryKeywords(category).length <= MAX_KEYWORDS);
  }
});

test("site graph names the organization and does not invent a search action", () => {
  const graph = buildSiteGraph({
    siteUrl: SITE_URL,
    siteName: "Bers.mn",
    description: "Тайлбар",
    facebookUrl: FACEBOOK_PAGE_URL,
    logoUrl: LOGO_URL,
  });
  const serialized = JSON.stringify(graph);
  assert.equal(serialized.includes("SearchAction"), false);
  const org = graph["@graph"][0];
  const website = graph["@graph"][1];
  assert.deepEqual(org["@type"], ["NewsMediaOrganization", "Organization"]);
  assert.equal(org.name, "Bers.mn");
  assert.deepEqual(org.alternateName, ALTERNATE_NAMES);
  assert.equal(org.logo.url, LOGO_URL);
  assert.deepEqual(org.sameAs, [FACEBOOK_PAGE_URL]);
  assert.equal(website["@type"], "WebSite");
  assert.equal(website.inLanguage, "mn");
  assert.equal(website.publisher["@id"], org["@id"]);
});

test("prints NewsArticle JSON-LD for one article", () => {
  const canonical = `${SITE_URL}/news/${nyc.slug}`;
  const data = buildArticleStructuredData(nyc, {
    canonicalUrl: canonical,
    imageUrl: "https://www.bers.mn/uploads/cover.jpg",
    siteUrl: SITE_URL,
    siteName: "Bers.mn",
    logoUrl: LOGO_URL,
    authorName: author.name,
    authorUrl: `${SITE_URL}${author.path}`,
  });
  console.log(`SAMPLE_ARTICLE_JSON_LD ${JSON.stringify(data)}`);

  const article = data["@graph"][0];
  const crumbs = data["@graph"][1];
  assert.equal(article["@type"], "NewsArticle");
  assert.equal(article.headline, nyc.title);
  assert.equal(article.datePublished, "2026-12-09");
  assert.equal(article.dateModified, "2026-12-09");
  assert.equal(article.author.name, author.name);
  assert.equal(article.publisher.name, "Bers.mn");
  assert.equal(article.publisher.logo.url, LOGO_URL);
  assert.deepEqual(article.image, ["https://www.bers.mn/uploads/cover.jpg"]);
  assert.equal(article.articleSection, "Цагаачлал & Хууль, бодлого");
  assert.equal(article.mainEntityOfPage, canonical);
  assert.ok(article.keywords.split(", ").length <= MAX_KEYWORDS);
  assert.equal(crumbs["@type"], "BreadcrumbList");
  assert.deepEqual(
    crumbs.itemListElement.map((item) => item.position),
    [1, 2, 3]
  );
  assert.equal(crumbs.itemListElement[1].item, `${SITE_URL}/category/law-policy`);

  const escaped = jsonLdString({ headline: "</script><script>alert(1)</script>" });
  assert.equal(escaped.includes("</script>"), false);
  assert.equal(JSON.parse(escaped).headline.includes("<script>"), true);
});

test("uses updatedAt as dateModified when the API provides it", () => {
  const data = buildArticleStructuredData(
    { ...nyc, updatedAt: "2026-12-09T18:30:00Z" },
    {
      canonicalUrl: `${SITE_URL}/news/${nyc.slug}`,
      imageUrl: "https://www.bers.mn/uploads/cover.jpg",
      siteUrl: SITE_URL,
      logoUrl: LOGO_URL,
      authorName: author.name,
      authorUrl: `${SITE_URL}${author.path}`,
    }
  );
  assert.equal(data["@graph"][0].datePublished, "2026-12-09");
  assert.equal(data["@graph"][0].dateModified, "2026-12-09T18:30:00.000Z");
});

test("Google News window is today and yesterday for dates, 48 hours for timestamps", () => {
  assert.equal(isWithinGoogleNewsWindow("2026-12-09", NOW), true);
  assert.equal(isWithinGoogleNewsWindow("2026-12-08", NOW), true);
  assert.equal(isWithinGoogleNewsWindow("2026-12-07", NOW), false);
  assert.equal(isWithinGoogleNewsWindow("2026-12-07T20:00:00Z", NOW), true);
  assert.equal(isWithinGoogleNewsWindow("2026-12-07T12:00:00Z", NOW), false);
  assert.equal(isWithinGoogleNewsWindow("", NOW), false);
});

test("sitemap lists articles, categories, and static pages, and skips drafts", () => {
  const entries = buildSitemapEntries(
    [
      nyc,
      {
        slug: "old-story",
        title: "Хуучин & <мэдээ>",
        date: "2026-07-16",
        categorySlug: "health",
        category: "Эрүүл мэнд",
      },
      {
        slug: "hidden",
        title: "Ноорог",
        date: "2026-12-09",
        status: "draft",
        categorySlug: "health",
      },
      {
        slug: "later",
        title: "Товлосон",
        date: "2026-12-20",
        publishAt: "2099-01-01T00:00:00.000Z",
        categorySlug: "community",
      },
    ],
    {
      siteUrl: SITE_URL,
      categories,
      authorPath: author.path,
      staticPaths: publicGuideAndStatePaths([{ slug: "colorado" }, { slug: "texas" }]),
    }
  );
  const urls = entries.map((entry) => entry.url);
  assert.ok(urls.includes(SITE_URL));
  assert.ok(urls.includes(`${SITE_URL}${author.path}`));
  assert.ok(urls.includes(`${SITE_URL}/category/law-policy`));
  assert.ok(urls.includes(`${SITE_URL}/guide`));
  assert.ok(urls.includes(`${SITE_URL}/state`));
  assert.ok(urls.includes(`${SITE_URL}/state/colorado`));
  assert.ok(urls.includes(`${SITE_URL}/state/texas`));
  assert.ok(urls.includes(`${SITE_URL}/news/${nyc.slug}`));
  assert.ok(urls.includes(`${SITE_URL}/news/old-story`));
  assert.equal(urls.includes(`${SITE_URL}/news/hidden`), false);
  assert.equal(urls.includes(`${SITE_URL}/news/later`), false);
  assert.equal(urls.includes(`${SITE_URL}/admin`), false);
  assert.equal(urls.includes(`${SITE_URL}/advertise`), false);
  const home = entries.find((entry) => entry.url === SITE_URL);
  const law = entries.find((entry) => entry.url === `${SITE_URL}/category/law-policy`);
  const health = entries.find((entry) => entry.url === `${SITE_URL}/category/health`);
  assert.equal(home.lastModified, "2026-12-09");
  assert.equal(law.lastModified, "2026-12-09");
  assert.equal(health.lastModified, "2026-07-16");
});

test("Google News sitemap keeps the last two days and escapes titles", () => {
  const xml = buildGoogleNewsSitemap(
    [
      { ...nyc, title: `New York & "утсаа" <MOIA>` },
      {
        slug: "old-story",
        title: "Хуучин мэдээ",
        date: "2026-07-16",
        categorySlug: "health",
      },
      {
        slug: "hidden",
        title: "Ноорог",
        date: "2026-12-09",
        status: "draft",
      },
      {
        slug: "later",
        title: "Товлосон",
        date: "2026-12-09",
        publishAt: "2099-01-01T00:00:00.000Z",
      },
    ],
    { siteUrl: SITE_URL, siteName: "Bers.mn", now: NOW }
  );
  assert.match(xml, /xmlns:news="http:\/\/www\.google\.com\/schemas\/sitemap-news\/0\.9"/);
  const parsed = parseXml(xml);
  assert.equal(parsed.urls.length, 1);
  assert.equal(parsed.urls[0].loc, `${SITE_URL}/news/${nyc.slug}`);
  assert.equal(parsed.urls[0].name, "Bers.mn");
  assert.equal(parsed.urls[0].language, "mn");
  assert.equal(parsed.urls[0].date, "2026-12-09");
  assert.equal(parsed.urls[0].title, `New York & "утсаа" <MOIA>`);
  assert.equal(xml.includes("old-story"), false);
  assert.equal(xml.includes("hidden"), false);
  assert.equal(xml.includes("later"), false);
});

test("robots.txt points at both sitemaps and blocks admin", () => {
  const robots = robotsConfig(SITE_URL);
  assert.deepEqual(robots.sitemap, [
    `${SITE_URL}/sitemap.xml`,
    `${SITE_URL}/news-sitemap.xml`,
  ]);
  assert.deepEqual(robots.rules.disallow, ["/admin", "/api/"]);
});

test("Google verification meta is omitted until the env var is set", () => {
  assert.equal(googleSiteVerification({}), null);
  assert.equal(googleSiteVerification({ NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: "  " }), null);
  assert.equal(
    googleSiteVerification({ NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: " abc123 " }),
    "abc123"
  );
});
