import { author } from "@/lib/author";

export const SITE_URL = "https://www.bers.mn";
export const SITE_NAME = "Bers.mn";
export const SITE_TITLE = "BERS.mn";
export const SITE_DESCRIPTION =
  "АНУ дахь Монголчуудад зориулсан мэдээллийн эх сурвалж";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-default.png`;
export const GA_MEASUREMENT_ID = "G-7R3P012JW8";
export const FACEBOOK_PAGE_URL =
  "https://www.facebook.com/profile.php?id=100066891752588";

/** Absolute https URL for social images. Upgrades http and fills a site default. */
export function toAbsoluteHttps(url) {
  if (typeof url !== "string") return DEFAULT_OG_IMAGE;
  const trimmed = url.trim();
  if (!trimmed) return DEFAULT_OG_IMAGE;

  let absolute = trimmed;
  if (absolute.startsWith("//")) {
    absolute = `https:${absolute}`;
  } else if (/^http:\/\//i.test(absolute)) {
    absolute = `https://${absolute.slice(absolute.indexOf("://") + 3)}`;
  } else if (/^https:\/\//i.test(absolute)) {
    // already absolute
  } else if (absolute.startsWith("/")) {
    absolute = `${SITE_URL}${absolute}`;
  } else {
    absolute = `${SITE_URL}/${absolute}`;
  }

  return absolute;
}

function cleanText(value, fallback) {
  const text = String(value || "")
    .replace(/\s+/g, " ")
    .trim();
  return text || fallback;
}

export const homeSocialMetadata = {
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: `${SITE_URL}/`,
    type: "website",
    siteName: SITE_NAME,
    images: [{ url: DEFAULT_OG_IMAGE }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
};

export function articleSocialMetadata(news, slug) {
  const title = cleanText(news?.title, SITE_TITLE);
  const description = cleanText(news?.summary, SITE_DESCRIPTION);
  const image = toAbsoluteHttps(news?.image);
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
      images: [{ url: image }],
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
