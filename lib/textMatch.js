function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function flexible(value) {
  return escapeRegExp(String(value).trim()).replace(/\s+/g, "\\s+");
}

// Grammatical endings on a foreign name: Денвер → Денверийн, Сиэтл → Сиэтлд.
// A one-letter ending is only allowed on a longer stem, so "мэн" does not
// match inside "мэнд".
const NAME_SUFFIX =
  /^(?:гийн|ийн|ын|ыг|ийг|аас|ээс|оос|өөс|аар|ээр|оор|өөр|тай|той|тэй|руу|рүү|ад|ид|нд|д|т|г|н)$/iu;

function followingLetters(after) {
  return /^[\p{L}]+/u.exec(after)?.[0] || "";
}

const SHORT_NAME_SUFFIX = /^(?:гийн|ийн|ын|ыг|ийг|ний|аас|ээс|оос|өөс|аар|ээр|оор|өөр)$/iu;

function suffixAllowed(stem, extra) {
  if (!extra) return true;
  if ([...String(stem)].length >= 5) return NAME_SUFFIX.test(extra);
  return SHORT_NAME_SUFFIX.test(extra);
}

/**
 * Match a place or topic name in mixed Mongolian and English text.
 * Latin terms need a real word edge. Cyrillic stems may take a suffix
 * (Денвер → Денверийн) so inflected spellings still count.
 */
export function textHasTerm(haystack, term, options = {}) {
  const text = String(haystack || "");
  const needle = String(term || "").trim();
  if (!text || !needle) return false;

  const cyrillic = /[\u0400-\u04FF]/.test(needle);
  const tail = cyrillic
    ? "(?=$|[^\\p{L}\\p{N}]|[а-яөүёА-ЯӨҮЁ])"
    : "(?=$|[^\\p{L}\\p{N}])";
  const re = new RegExp(`(?:^|[^\\p{L}\\p{N}])(${flexible(needle)})${tail}`, "giu");

  for (const match of text.matchAll(re)) {
    const start = match.index + (match[0].length - match[1].length);
    const before = text.slice(0, start);
    const after = text.slice(start + match[1].length);
    if (cyrillic && !suffixAllowed(needle, followingLetters(after))) continue;
    if (blockedBefore(before, options.notPrecededBy)) continue;
    if (blockedAfter(after, options.notFollowedBy)) continue;
    return true;
  }
  return false;
}

function blockedBefore(before, words) {
  if (!words?.length) return false;
  return words.some((word) =>
    new RegExp(`(?:^|[^\\p{L}\\p{N}])${flexible(word)}\\s+$`, "iu").test(before)
  );
}

function blockedAfter(after, words) {
  if (!words?.length) return false;
  return words.some((word) =>
    new RegExp(`^\\s*[,\\-–—]?\\s*${flexible(word)}(?=$|[^\\p{L}\\p{N}])`, "iu").test(after)
  );
}

export function articleTagsText(article) {
  const tags = article?.tags;
  if (Array.isArray(tags)) return tags.map((tag) => String(tag)).join("\n");
  return tags == null ? "" : String(tags);
}
