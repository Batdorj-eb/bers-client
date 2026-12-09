import { articleTagsText, textHasTerm } from "./textMatch.js";

/**
 * Practical topics for "Америкт амьдрах заавар".
 * Specific phrases are matched in the title, summary, tags, and body.
 * Short broad words (виз, хууль) are matched only in the title, summary, and tags,
 * so a passing mention in the body does not pull in every news story.
 * `scope: "all"` searches the body as well. `scope: "lead"` does not.
 */
export const GUIDE_TOPICS = [
  {
    id: "license",
    label: "Жолооны үнэмлэх",
    terms: [
      { text: "жолооны үнэмлэх", scope: "all" },
      { text: "driver's license", scope: "all" },
      { text: "drivers license", scope: "all" },
      { text: "driver license", scope: "all" },
      { text: "DMV", scope: "all" },
      { text: "REAL ID", scope: "all" },
    ],
  },
  {
    id: "fines",
    label: "Торгууль",
    terms: [
      { text: "торгууль", scope: "lead" },
      { text: "traffic ticket", scope: "all" },
      { text: "parking ticket", scope: "all" },
      { text: "speeding ticket", scope: "all" },
    ],
  },
  {
    id: "wage",
    label: "Хөдөлмөрийн хөлс",
    terms: [
      { text: "доод цалин", scope: "all" },
      { text: "minimum wage", scope: "all" },
      { text: "хөдөлмөрийн хөлс", scope: "all" },
      { text: "цалингийн доод", scope: "all" },
    ],
  },
  {
    id: "rent",
    label: "Байр түрээслэх",
    terms: [
      { text: "түрээс", scope: "lead" },
      { text: "түрээсл", scope: "lead" },
      { text: "байр хөлс", scope: "all" },
      { text: "landlord", scope: "all" },
      { text: "renting", scope: "all" },
    ],
  },
  {
    id: "visa",
    label: "Виз",
    terms: [
      { text: "виз", scope: "lead" },
      { text: "visa", scope: "lead" },
      { text: "green card", scope: "all" },
      { text: "ногоон карт", scope: "all" },
      { text: "иргэншил", scope: "lead" },
      { text: "H-1B", scope: "all" },
      { text: "F-1", scope: "all" },
      { text: "OPT", scope: "all" },
      { text: "CPT", scope: "all" },
      { text: "USCIS", scope: "lead" },
    ],
  },
  {
    id: "law",
    label: "Хууль",
    terms: [
      { text: "хууль", scope: "lead" },
      { text: "дүрэм", scope: "lead" },
    ],
  },
  {
    id: "camping",
    label: "Зуслан",
    terms: [
      { text: "зуслан", scope: "all" },
      { text: "camping", scope: "all" },
      { text: "campground", scope: "all" },
      { text: "кемп", scope: "all" },
    ],
  },
];

const GUIDE_CATEGORY_SLUGS = new Set([
  "guide",
  "guides",
  "how-to",
  "howto",
  "evergreen",
  "zaavar",
]);

export function findGuideTopic(id) {
  if (!id) return null;
  return GUIDE_TOPICS.find((topic) => topic.id === String(id)) || null;
}

export function isGuideCategory(article) {
  const slug = String(article?.categorySlug || "").toLowerCase();
  if (GUIDE_CATEGORY_SLUGS.has(slug)) return true;
  return /заавар/i.test(String(article?.category || ""));
}

function leadText(article) {
  return [article?.title, article?.summary, articleTagsText(article)].filter(Boolean).join("\n");
}

function fullText(article) {
  return [leadText(article), article?.content].filter(Boolean).join("\n");
}

export function topicMatches(article, topic) {
  if (!article || !topic) return false;
  const lead = leadText(article);
  const all = fullText(article);
  return topic.terms.some((term) =>
    textHasTerm(term.scope === "all" ? all : lead, term.text)
  );
}

function matchingTopic(article, topics) {
  return topics.find((topic) => topicMatches(article, topic)) || null;
}

/**
 * Articles for the guide, newest-first when the caller passes the API order.
 * Each article is kept once, under the most specific matching topic.
 * A guide category, if the API ever adds one, is included even without a keyword.
 */
export function selectGuideArticles(articles, { topicId } = {}) {
  const topic = findGuideTopic(topicId);
  const topics = topic ? [topic] : GUIDE_TOPICS;
  const picked = [];

  for (const article of Array.isArray(articles) ? articles : []) {
    if (!article?.slug) continue;
    const matched = matchingTopic(article, topics);
    if (matched) {
      picked.push({ article, topic: matched });
      continue;
    }
    if (!topic && isGuideCategory(article)) {
      picked.push({ article, topic: null });
    }
  }

  return picked;
}

export function guideTopicsPresent(articles) {
  return GUIDE_TOPICS.filter((topic) =>
    (Array.isArray(articles) ? articles : []).some(
      (article) => article?.slug && topicMatches(article, topic)
    )
  );
}
