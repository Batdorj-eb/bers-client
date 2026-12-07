import { formatFeatureUntil } from "./featured.js";

export const DENVER_TZ = "America/Denver";

function zoneParts(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(ms));
  const read = (type) => parts.find((part) => part.type === type)?.value || "";
  let hour = Number(read("hour"));
  if (hour === 24) hour = 0;
  return {
    year: Number(read("year")),
    month: Number(read("month")),
    day: Number(read("day")),
    hour,
    minute: Number(read("minute")),
    second: Number(read("second")),
  };
}

function zoneOffsetMs(ms, timeZone) {
  const part = zoneParts(ms, timeZone);
  const asUtc = Date.UTC(
    part.year,
    part.month - 1,
    part.day,
    part.hour,
    part.minute,
    part.second
  );
  return asUtc - ms;
}

export function denverToday(now = new Date()) {
  const current = now instanceof Date ? now : new Date(now);
  const part = zoneParts(current.getTime(), DENVER_TZ);
  const month = String(part.month).padStart(2, "0");
  const day = String(part.day).padStart(2, "0");
  return `${part.year}-${month}-${day}`;
}

export function denverLocalToIso(local) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(
    String(local || "").trim()
  );
  if (!match) throw new Error("Огноо, цаг буруу байна.");

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6] || 0);
  if (hour > 23 || minute > 59 || second > 59) {
    throw new Error("Огноо, цаг буруу байна.");
  }

  const wallUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  let utc = wallUtc - zoneOffsetMs(wallUtc, DENVER_TZ);
  utc = wallUtc - zoneOffsetMs(utc, DENVER_TZ);
  const back = zoneParts(utc, DENVER_TZ);
  if (
    back.year !== year ||
    back.month !== month ||
    back.day !== day ||
    back.hour !== hour ||
    back.minute !== minute
  ) {
    throw new Error("Энэ цаг Денверт байхгүй.");
  }
  return new Date(utc).toISOString();
}

export function denverPartsFromIso(iso) {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  const part = zoneParts(ms, DENVER_TZ);
  return {
    date: `${part.year}-${String(part.month).padStart(2, "0")}-${String(part.day).padStart(2, "0")}`,
    time: `${String(part.hour).padStart(2, "0")}:${String(part.minute).padStart(2, "0")}`,
  };
}

export function isScheduled(item, now = Date.now()) {
  if (item == null || item.publishAt == null || item.publishAt === "") return false;
  const time = Date.parse(item.publishAt);
  if (!Number.isFinite(time)) return false;
  const current = typeof now === "number" ? now : new Date(now).getTime();
  if (!Number.isFinite(current)) return false;
  return time > current;
}

export function filterPublicNews(items, now = Date.now()) {
  if (!Array.isArray(items)) return [];
  return items.filter((item) => !isScheduled(item, now));
}

export function formatScheduleLabel(value) {
  return formatFeatureUntil(value, { timeZone: DENVER_TZ });
}

export function toNewsPayload(form, now = new Date()) {
  const date = form?.date || denverToday(now);
  const time = String(form?.publishTime || "").trim();
  const { publishTime, ...rest } = form || {};
  if (!time) return { ...rest, date, publishAt: null };
  return {
    ...rest,
    date,
    publishAt: denverLocalToIso(`${date}T${time}`),
  };
}
