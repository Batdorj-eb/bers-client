const MAX_POINTS = 3;
const DERIVED_MIN = 36;
const EXPLICIT_MIN = 2;

const SECTION_END = /^(магадлал|эх\s+сурвалж|зураг)(?=$|[\s:;,.])/i;

function cleanLine(value) {
  return String(value || "")
    .replace(/^[-*•]\s+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function norm(value) {
  return cleanLine(value).toLowerCase();
}

/** Split on sentence endings. Keeps decimals such as 1.5 intact. */
export function splitSentences(value) {
  const text = cleanLine(value);
  if (!text) return [];

  const sentences = [];
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch !== "." && ch !== "?" && ch !== "!") continue;
    const prev = text[i - 1] || "";
    const next = text[i + 1] || "";
    if (ch === "." && /\d/.test(prev) && /\d/.test(next)) continue;
    if (ch === "." && (next === "." || prev === ".")) continue;
    if (next && !/\s/.test(next)) continue;
    const sentence = text.slice(start, i + 1).trim();
    if (sentence) sentences.push(sentence);
    while (i + 1 < text.length && /\s/.test(text[i + 1])) i += 1;
    start = i + 1;
  }
  const tail = text.slice(start).trim();
  if (tail) sentences.push(tail);
  return sentences;
}

function fieldValues(article) {
  return [
    article?.keyPoints,
    article?.key_points,
    article?.highlights,
    article?.takeaways,
  ];
}

function pointsFromValue(value) {
  if (Array.isArray(value)) {
    return value.flatMap((item) => pointsFromValue(item));
  }
  const text = String(value ?? "").trim();
  if (!text) return [];

  const lines = text
    .split(/\n+/)
    .map(cleanLine)
    .filter((line) => line.length >= EXPLICIT_MIN);

  if (lines.length >= 2) return lines;
  if (text.includes("\n")) return lines;

  const sentences = splitSentences(text).filter((line) => line.length >= EXPLICIT_MIN);
  if (sentences.length >= 2) return sentences;
  return lines.length ? lines : sentences;
}

function overlapsSummary(sentence, summary) {
  const point = norm(sentence);
  const lead = norm(summary);
  if (!point || !lead) return false;
  if (lead.includes(point) || point.includes(lead)) return true;
  const probe = point.slice(0, 48);
  return probe.length >= 32 && lead.includes(probe);
}

function newsParagraphs(content) {
  const paragraphs = String(content || "")
    .split("\n")
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const body = [];
  for (const paragraph of paragraphs) {
    if (SECTION_END.test(paragraph)) break;
    body.push(paragraph);
  }
  return body;
}

function shortenDerived(sentence) {
  const text = cleanLine(sentence);
  if (text.length <= 220) return text;
  const window = text.slice(0, 210);
  const comma = Math.max(window.lastIndexOf(", "), window.lastIndexOf("; "));
  if (comma >= 90) return text.slice(0, comma).trim();
  return text;
}

function derivedFromBody(content, summary, max) {
  const points = [];
  const seen = new Set();
  for (const paragraph of newsParagraphs(content)) {
    const sentence = splitSentences(paragraph).find((line) => line.length >= DERIVED_MIN);
    if (!sentence || overlapsSummary(sentence, summary)) continue;
    const point = shortenDerived(sentence);
    const key = norm(point);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    points.push(point);
    if (points.length >= max) return points;
  }
  return points;
}

/**
 * 2–3 short lines for the "Гол санаа" box.
 * Prefers keyPoints / key_points / highlights / takeaways, then excerpt,
 * then a summary written as one point per line. A single-paragraph summary
 * stays the article lead, so bullets then come from the first body sentences.
 * Returns [] when nothing usable is left.
 */
export function extractKeyPoints(article, { max = MAX_POINTS } = {}) {
  if (!article || typeof article !== "object") return [];
  const limit = Math.max(1, max);

  for (const value of fieldValues(article)) {
    const points = pointsFromValue(value);
    if (points.length) return points.slice(0, limit);
  }

  const summary = String(article.summary || "");
  const excerpt = pointsFromValue(article.excerpt);
  if (excerpt.length && norm(excerpt.join(" ")) !== norm(summary)) {
    return excerpt.slice(0, limit);
  }

  if (summary.includes("\n")) {
    const lines = pointsFromValue(summary);
    if (lines.length >= 2) return lines.slice(0, limit);
  }

  const derived = derivedFromBody(article.content, summary, limit);
  if (derived.length >= 2) return derived.slice(0, limit);

  const body = String(article.content || "").trim();
  if (!body) {
    const fromSummary = splitSentences(summary).filter((line) => line.length >= DERIVED_MIN);
    if (fromSummary.length >= 2) return fromSummary.slice(0, limit);
  }

  return [];
}
