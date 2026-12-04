/**
 * Home-hero pin.
 *
 * bers-backend does not store this yet. A pin is active only when
 * `featuredUntil` is an ISO timestamp strictly in the future. Among active
 * pins, the latest `featuredAt` wins. If nothing is active, the hero stays
 * the first item, which the news API returns newest-first.
 */

export const FEATURE_DAY_OPTIONS = [1, 2, 3, 7];
export const DEFAULT_FEATURE_DAYS = 2;

export const FEATURE_UNSUPPORTED_MESSAGE =
  "Сервер онцлох хугацааг хадгалахгүй байна. Мэдээний агуулгыг өөрчлөөгүй.";

const DAY_MS = 24 * 60 * 60 * 1000;
const SAVE_TOLERANCE_MS = 2000;

export function parseFeatureTime(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return null;
  return time;
}

export function isFeaturedActive(item, now = Date.now()) {
  const until = parseFeatureTime(item?.featuredUntil);
  if (until == null) return false;
  const current = typeof now === "number" ? now : new Date(now).getTime();
  if (!Number.isFinite(current)) return false;
  return until > current;
}

export function pickFeaturedArticle(items, now = Date.now()) {
  const list = Array.isArray(items) ? items : [];
  let best = null;
  let bestAt = null;
  let bestIndex = -1;

  for (let index = 0; index < list.length; index += 1) {
    const item = list[index];
    if (!isFeaturedActive(item, now)) continue;
    const at = parseFeatureTime(item?.featuredAt);
    const rank = at == null ? Number.NEGATIVE_INFINITY : at;
    if (best == null || rank > bestAt || (rank === bestAt && index < bestIndex)) {
      best = item;
      bestAt = rank;
      bestIndex = index;
    }
  }

  return best;
}

export function arrangeHomeNews(items, now = Date.now()) {
  const list = Array.isArray(items)
    ? items.filter((item) => item && typeof item === "object")
    : [];
  const pinned = pickFeaturedArticle(list, now);
  const featured = pinned || list[0] || null;
  if (!featured) return { featured: null, rest: [] };

  const rest = list.filter((item) => {
    if (item === featured) return false;
    if (featured.slug && item.slug === featured.slug) return false;
    return true;
  });

  return { featured, rest };
}

export function featureUntilFromChoice({
  mode = "days",
  days = DEFAULT_FEATURE_DAYS,
  endDate = "",
  now = new Date(),
} = {}) {
  const current = now instanceof Date ? now : new Date(now);
  if (!Number.isFinite(current.getTime())) {
    throw new Error("Онцлох хугацааг тооцоолж чадсангүй.");
  }

  if (mode === "date") {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(endDate || ""));
    if (!match) throw new Error("Дуусах огноо сонгоно уу.");
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const end = new Date(year, month - 1, day, 23, 59, 59, 0);
    if (
      end.getFullYear() !== year ||
      end.getMonth() !== month - 1 ||
      end.getDate() !== day
    ) {
      throw new Error("Дуусах огноо сонгоно уу.");
    }
    if (end.getTime() <= current.getTime()) {
      throw new Error("Дуусах огноо өнгөрсөн байна.");
    }
    return end.toISOString();
  }

  const count = FEATURE_DAY_OPTIONS.includes(Number(days))
    ? Number(days)
    : DEFAULT_FEATURE_DAYS;
  return new Date(current.getTime() + count * DAY_MS).toISOString();
}

export function featureWasSaved(saved, expectedUntil) {
  if (!saved || typeof saved !== "object") return false;
  if (!Object.prototype.hasOwnProperty.call(saved, "featuredUntil")) return false;

  if (expectedUntil == null) {
    return saved.featuredUntil == null || saved.featuredUntil === "";
  }

  const got = parseFeatureTime(saved.featuredUntil);
  const want = parseFeatureTime(expectedUntil);
  if (got == null || want == null) return false;
  return Math.abs(got - want) <= SAVE_TOLERANCE_MS;
}

function datePart(parts, type) {
  return (parts.find((part) => part.type === type)?.value || "").replace(/\D/g, "");
}

export function formatFeatureUntil(value, { timeZone } = {}) {
  const time = parseFeatureTime(value);
  if (time == null) return "";
  const parts = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).formatToParts(new Date(time));
  const month = String(Number(datePart(parts, "month")));
  const day = String(Number(datePart(parts, "day")));
  const hour = datePart(parts, "hour").padStart(2, "0");
  const minute = datePart(parts, "minute").padStart(2, "0");
  return `${datePart(parts, "year")} оны ${month}-р сарын ${day}, ${hour}:${minute}`;
}

export function messageForFeatureError(err) {
  const status = err?.status;
  if (status === 401 || status === 403) {
    return "Энэ үйлдлийг хийх эрх хүрэхгүй байна. Мэдээний агуулгыг өөрчлөөгүй.";
  }
  if (status === 404 || status === 405 || status === 501) {
    return FEATURE_UNSUPPORTED_MESSAGE;
  }
  if (!status || status === 400) return FEATURE_UNSUPPORTED_MESSAGE;
  return "Онцолж чадсангүй. Мэдээний агуулгыг өөрчлөөгүй.";
}
