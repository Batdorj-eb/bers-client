import { author } from "@/lib/author";
import {
  absoluteSocialImageUrl,
  mimeFromExtension,
  probeRemoteImage,
} from "@/lib/ogImage";

export const SITE_URL = "https://www.bers.mn";
export const SITE_NAME = "Bers.mn";
export const SITE_TITLE = "BERS.mn";
export const SITE_DESCRIPTION =
  "АНУ дахь Монголчуудад зориулсан мэдээллийн эх сурвалж";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-default.png`;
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
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: `${SITE_URL}/`,
    type: "website",
    siteName: SITE_NAME,
    images: [defaultSocialImage(SITE_TITLE)],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [defaultSocialImage(SITE_TITLE)],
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
  const description = cleanText(news?.summary, SITE_DESCRIPTION);
  const image = await socialImage(toAbsoluteHttps(news?.image), title);
  const url = `${SITE_URL}/news/${encodeURIComponent(slug)}`;

  return {
    title: `${title} | BERS.mn`,
    description,
    authors: [{ name: author.name }],
    openGraph: {
      title,
      description,
      url,
      type: "article",
      siteName: SITE_NAME,
      images: [image],
      authors: [author.name],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
