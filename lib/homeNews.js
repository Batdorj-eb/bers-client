/**
 * Homepage window.
 *
 * The news API returns every article, newest first, and each `date` is a
 * calendar day (YYYY-MM-DD). "Today" and "yesterday" are those calendar days
 * in America/Denver. A full timestamp, if one ever arrives, is converted to
 * the Denver calendar day. Category pages do not use this filter.
 *
 * An active hero pin (`featuredUntil` strictly in the future) stays on the
 * homepage even when its date is older. If nothing falls on today or
 * yesterday, the newest calendar day that does have articles is shown so the
 * homepage is not empty.
 */

export const HOME_TIME_ZONE = "America/Denver";

function asDate(now) {
  const date = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export function calendarDateInTimeZone(instant, timeZone = HOME_TIME_ZONE) {
  const date = asDate(instant);
  if (!date) return null;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = (type) => parts.find((part) => part.type === type)?.value;
  const year = value("year");
  const month = value("month");
  const day = value("day");
  if (!year || !month || !day) return null;
  return `${year}-${month}-${day}`;
}

export function shiftCalendarDate(key, days) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || "");
  if (!match) return null;
  const utc = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

function hasTimeComponent(value) {
  return /[T\s]\d{1,2}:\d{2}/.test(value) || /[zZ]$/.test(value) || /[+-]\d{2}:?\d{2}$/.test(value);
}

/** Calendar day for an article `date` field. Date-only values are not shifted. */
export function articleDateKey(value, timeZone = HOME_TIME_ZONE) {
  if (value instanceof Date) return calendarDateInTimeZone(value, timeZone);
  if (value == null) return null;
  const raw = String(value).trim();
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  if (!hasTimeComponent(raw)) {
    const prefix = raw.slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(prefix) ? prefix : null;
  }
  const time = Date.parse(raw);
  if (!Number.isFinite(time)) return null;
  return calendarDateInTimeZone(time, timeZone);
}

function parseTime(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : null;
}

function activePin(items, now) {
  const current = asDate(now)?.getTime();
  if (current == null) return null;
  let best = null;
  let bestAt = null;
  let bestIndex = -1;

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    const until = parseTime(item?.featuredUntil);
    if (until == null || until <= current) continue;
    const at = parseTime(item?.featuredAt);
    const rank = at == null ? Number.NEGATIVE_INFINITY : at;
    if (best == null || rank > bestAt || (rank === bestAt && index < bestIndex)) {
      best = item;
      bestAt = rank;
      bestIndex = index;
    }
  }

  return best;
}

function sameArticle(pin, item) {
  if (item === pin) return true;
  return Boolean(pin?.slug) && item?.slug === pin.slug;
}

export function selectHomeArticles(items, now = new Date()) {
  const list = Array.isArray(items)
    ? items.filter((item) => item && typeof item === "object")
    : [];
  if (list.length === 0) return [];

  const today = calendarDateInTimeZone(now);
  const yesterday = shiftCalendarDate(today, -1);
  const recent = list.filter((item) => {
    const key = articleDateKey(item.date);
    return key != null && (key === today || key === yesterday);
  });

  let chosen = recent;
  if (chosen.length === 0) {
    let latest = null;
    for (const item of list) {
      const key = articleDateKey(item.date);
      if (key && (latest == null || key > latest)) latest = key;
    }
    chosen = latest ? list.filter((item) => articleDateKey(item.date) === latest) : list;
  }

  const pin = activePin(list, now);
  if (!pin) return chosen;
  return [pin, ...chosen.filter((item) => !sameArticle(pin, item))];
}
