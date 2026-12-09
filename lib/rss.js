import { mimeFromExtension } from "./ogImage.js";
import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL, toAbsoluteHttps } from "./site.js";

const RSS_LIMIT = 15;

export function escapeXml(value) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function articleLink(slug) {
  return `${SITE_URL}/news/${encodeURIComponent(String(slug))}`;
}

export function toRfc822(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const day = raw.slice(0, 10);
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(day) ? `${day}T12:00:00Z` : raw;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toUTCString();
}

function imageTags(image) {
  if (typeof image !== "string" || !image.trim()) return "";
  const url = toAbsoluteHttps(image.trim());
  const type = mimeFromExtension(url) || "image/jpeg";
  const safeUrl = escapeXml(url);
  const safeType = escapeXml(type);
  return [
    `<enclosure url="${safeUrl}" length="0" type="${safeType}" />`,
    `<media:content url="${safeUrl}" medium="image" type="${safeType}" />`,
  ].join("");
}

function renderItem(item) {
  const slug = String(item?.slug || "").trim();
  const title = String(item?.title || "").trim();
  if (!slug || !title) return "";

  const link = articleLink(slug);
  const pubDate = toRfc822(item?.date);
  const summary = String(item?.summary || "").replace(/\s+/g, " ").trim();

  return [
    "<item>",
    `<title>${escapeXml(title)}</title>`,
    `<link>${escapeXml(link)}</link>`,
    `<guid isPermaLink="true">${escapeXml(link)}</guid>`,
    `<description>${escapeXml(summary)}</description>`,
    pubDate ? `<pubDate>${escapeXml(pubDate)}</pubDate>` : "",
    imageTags(item?.image),
    "</item>",
  ].join("");
}

export function buildRssDocument(items, now = new Date()) {
  const list = (Array.isArray(items) ? items : []).slice(0, RSS_LIMIT);
  const self = `${SITE_URL}/rss.xml`;
  const built = now.toUTCString();

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:atom="http://www.w3.org/2005/Atom">`,
    `<channel>`,
    `<title>${escapeXml(SITE_TITLE)}</title>`,
    `<link>${escapeXml(`${SITE_URL}/`)}</link>`,
    `<description>${escapeXml(SITE_DESCRIPTION)}</description>`,
    `<language>mn</language>`,
    `<lastBuildDate>${escapeXml(built)}</lastBuildDate>`,
    `<atom:link href="${escapeXml(self)}" rel="self" type="application/rss+xml" />`,
    list.map(renderItem).join(""),
    `</channel>`,
    `</rss>`,
  ].join("");
}
