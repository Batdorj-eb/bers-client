import { author } from "./author.js";
import {
  absoluteSocialImageUrl,
  mimeFromExtension,
  probeRemoteImage,
} from "./ogImage.js";
import {
  articleDescription,
  articleKeywords,
  articleLastModified,
  articlePublishedRaw,
  HOME_KEYWORDS,
  HOME_TITLE,
  publicationDateValue,
  SITE_DESCRIPTION,
  TITLE_TEMPLATE,
} from "./seo.js";

export const SITE_URL = "https://www.bers.mn";
export const SITE_NAME = "Bers.mn";
export const SITE_TITLE = "BERS.mn";
export { HOME_TITLE, SITE_DESCRIPTION, TITLE_TEMPLATE };
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-default.png`;
export const LOGO_URL = `${SITE_URL}/bers-logo.svg`;
export const GA_MEASUREMENT_ID = "G-7R3P012JW8";
export const FACEBOOK_PAGE_URL =
  "https://www.facebook.com/profile.php?id=100066891752588";

const DEFAULT_OG_IMAGE_META = {
  width: 1200,
  height: 630,
  type: "image/png",
};

/** Absolute https URL for social images. Upgrades http and fills a site default. */
export function toAbsoluteHttps(url) {
  return absoluteSocialImageUrl(url, SITE_URL, DEFAULT_OG_IMAGE);
}

/**
 * URL for an <img>, CSS background, or image preload.
 * `http://bers.mn/...` and `http://www.bers.mn/...` become `https://www.bers.mn/...`.
 * A relative `/uploads/...` path becomes an absolute https URL.
 * An empty value stays empty so a missing cover is not replaced by the OG image.
 */
export function displayImageUrl(url) {
  if (typeof url !== "string" || !url.trim()) return "";
  return absoluteSocialImageUrl(url, SITE_URL, "");
}

function cleanText(value, fallback) {
  const text = String(value || "")
    .replace(/\s+/g, " ")
    .trim();
  return text || fallback;
}

function defaultSocialImage(alt) {
  return {
    url: DEFAULT_OG_IMAGE,
    secureUrl: DEFAULT_OG_IMAGE,
    alt,
    ...DEFAULT_OG_IMAGE_META,
  };
}

export const homeSocialMetadata = {
  title: { absolute: HOME_TITLE },
  description: SITE_DESCRIPTION,
  keywords: HOME_KEYWORDS,
  alternates: { canonical: `${SITE_URL}/` },
  openGraph: {
    title: HOME_TITLE,
    description: SITE_DESCRIPTION,
    url: `${SITE_URL}/`,
    type: "website",
    locale: "mn_MN",
    siteName: SITE_NAME,
    images: [defaultSocialImage(SITE_NAME)],
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: SITE_DESCRIPTION,
    images: [defaultSocialImage(SITE_NAME)],
  },
};

function builtinImageMeta(url) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname === "bers.mn" || parsed.hostname === "www.bers.mn";
    if (host && parsed.pathname === "/og-default.png") return DEFAULT_OG_IMAGE_META;
  } catch {
    return null;
  }
  return null;
}

/**
 * Facebook shows the cover on the first share only when og:image:width and
 * og:image:height are already in the HTML. Without them the crawler downloads
 * the file asynchronously and the first preview is a text card.
 */
async function socialImage(url, alt) {
  const meta = builtinImageMeta(url) || (await probeRemoteImage(url));
  const image = {
    url,
    secureUrl: url,
    alt,
  };
  const type = meta?.type || mimeFromExtension(url);
  if (type) image.type = type;
  if (meta?.width > 0 && meta?.height > 0) {
    image.width = meta.width;
    image.height = meta.height;
  }
  return image;
}

export async function articleSocialMetadata(news, slug) {
  const title = cleanText(news?.title, SITE_TITLE);
  const description = articleDescription(news, SITE_DESCRIPTION);
  const keywords = articleKeywords(news);
  const image = await socialImage(toAbsoluteHttps(news?.image), title);
  const url = `${SITE_URL}/news/${encodeURIComponent(slug)}`;
  const published = publicationDateValue(articlePublishedRaw(news));
  const modified = publicationDateValue(articleLastModified(news));
  const section = cleanText(news?.category, "");

  return {
    title,
    description,
    keywords,
    authors: [{ name: author.name, url: author.path }],
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "article",
      locale: "mn_MN",
      siteName: SITE_NAME,
      images: [image],
      authors: [author.name],
      ...(published ? { publishedTime: published } : {}),
      ...(modified ? { modifiedTime: modified } : {}),
      ...(section ? { section } : {}),
      tags: keywords,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
