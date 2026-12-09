const SITE_FALLBACK = "https://www.bers.mn";

export function articlePageUrl(slug, siteUrl = SITE_FALLBACK) {
  const base = String(siteUrl || SITE_FALLBACK).replace(/\/$/, "");
  return `${base}/news/${encodeURIComponent(slug || "")}`;
}

export function facebookShareUrl(pageUrl) {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`;
}

/**
 * Messenger share. Phones open the app. Desktop uses the Facebook send dialog.
 * No tracking parameters are added.
 */
export function messengerShareUrl(pageUrl, { mobile = false, appId = "" } = {}) {
  const link = encodeURIComponent(pageUrl);
  if (mobile) return `fb-messenger://share/?link=${link}`;

  const params = new URLSearchParams({
    link: pageUrl,
    redirect_uri: pageUrl,
    display: "popup",
  });
  const id = String(appId || "").trim();
  if (id) params.set("app_id", id);
  return `https://www.facebook.com/dialog/send?${params.toString()}`;
}
