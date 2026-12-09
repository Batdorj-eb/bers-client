import { articleTagsText, textHasTerm } from "./textMatch.js";

function term(text, options = {}) {
  return { text, ...options };
}

/**
 * US states and the District of Columbia.
 * Names on the page stay in English. Matchers include the English name,
 * a common Mongolian spelling, and major city names in both languages.
 * A city mention counts for its state. Kansas City is Missouri, not Kansas.
 * Washington, D.C. is not the state of Washington.
 */
export const US_STATES = [
  state("alabama", "Alabama", ["Alabama", "Алабама", "Birmingham", "Montgomery"]),
  state("alaska", "Alaska", ["Alaska", "Аляска", "Anchorage", "Анкориж"]),
  state("arizona", "Arizona", ["Arizona", "Аризона", "Phoenix", "Финикс", "Tucson"], {
    cities: ["Phoenix", "Tucson"],
  }),
  state("arkansas", "Arkansas", ["Arkansas", "Арканзас", "Little Rock"]),
  state("california", "California", [
    "California",
    "Калифорни",
    "Los Angeles",
    "Лос-Анжелес",
    "Лос Анжелес",
    "San Francisco",
    "Сан-Франциско",
    "Сан Франциско",
    "San Diego",
    "Сан-Диего",
    "San Jose",
    "Oakland",
    "Оакланд",
    "Sacramento",
    "Bay Area",
    "Бэй Эриа",
    "Irvine",
  ], { cities: ["Los Angeles", "San Francisco", "San Diego", "Oakland"] }),
  state("colorado", "Colorado", [
    "Colorado",
    "Колорадо",
    "Denver",
    "Денвер",
    "Aurora",
    "Аурора",
    "Colorado Springs",
    "Boulder",
    "Fort Collins",
    "myColorado",
  ], { cities: ["Denver", "Aurora", "Colorado Springs"] }),
  state("connecticut", "Connecticut", ["Connecticut", "Коннектикут", "Hartford"]),
  state("delaware", "Delaware", ["Delaware", "Делавэр", "Wilmington"]),
  state("district-of-columbia", "Washington, D.C.", [
    "District of Columbia",
    "Washington, D.C.",
    "Washington DC",
    "Washington D.C.",
    "Вашингтон Ди Си",
    "D.C.",
  ], { aliases: ["washington-dc", "dc"], cities: ["Washington, D.C."] }),
  state("florida", "Florida", [
    "Florida",
    "Флорида",
    "Miami",
    "Майами",
    "Orlando",
    "Орландо",
    "Tampa",
    "Jacksonville",
  ], { cities: ["Miami", "Orlando", "Tampa"] }),
  state("georgia", "Georgia", ["Georgia", "Жоржиа", "Atlanta", "Атланта"], {
    cities: ["Atlanta"],
  }),
  state("hawaii", "Hawaii", ["Hawaii", "Хавай", "Honolulu", "Хонолулу"]),
  state("idaho", "Idaho", ["Idaho", "Айдахо", "Boise"]),
  state("illinois", "Illinois", ["Illinois", "Иллинойс", "Chicago", "Чикаго"], {
    cities: ["Chicago"],
  }),
  state("indiana", "Indiana", ["Indiana", "Индиана", "Indianapolis"]),
  state("iowa", "Iowa", ["Iowa", "Айова", "Des Moines"]),
  state("kansas", "Kansas", [
    term("Kansas", { notFollowedBy: ["City", "Сити"] }),
    term("Канзас", { notFollowedBy: ["Сити", "City"] }),
    "Wichita",
  ], { cities: ["Wichita"] }),
  state("kentucky", "Kentucky", ["Kentucky", "Кентукки", "Louisville", "Lexington"]),
  state("louisiana", "Louisiana", ["Louisiana", "Луизиана", "New Orleans"]),
  state("maine", "Maine", ["Maine", "Мэн"]),
  state("maryland", "Maryland", ["Maryland", "Мэриланд", "Baltimore", "Балтимор", "Bethesda"], {
    cities: ["Baltimore"],
  }),
  state("massachusetts", "Massachusetts", ["Massachusetts", "Массачусетс", "Boston", "Бостон"], {
    cities: ["Boston"],
  }),
  state("michigan", "Michigan", ["Michigan", "Мичиган", "Detroit", "Детройт", "Ann Arbor"], {
    cities: ["Detroit"],
  }),
  state("minnesota", "Minnesota", [
    "Minnesota",
    "Миннесота",
    "Minneapolis",
    "Миннеаполис",
    "Saint Paul",
    "St. Paul",
  ], { cities: ["Minneapolis"] }),
  state("mississippi", "Mississippi", ["Mississippi", "Миссисипи"]),
  state("missouri", "Missouri", [
    "Missouri",
    "Миссури",
    "Kansas City",
    "Канзас-Сити",
    "Канзас Сити",
    "St. Louis",
    "Saint Louis",
  ], { cities: ["Kansas City", "St. Louis"] }),
  state("montana", "Montana", ["Montana", "Монтана", "Billings"]),
  state("nebraska", "Nebraska", ["Nebraska", "Небраска", "Omaha"]),
  state("nevada", "Nevada", ["Nevada", "Невада", "Las Vegas", "Лас-Вегас", "Лас Вегас", "Reno"], {
    cities: ["Las Vegas", "Reno"],
  }),
  state("new-hampshire", "New Hampshire", ["New Hampshire", "Нью-Хэмпшир", "Нью Хэмпшир"]),
  state("new-jersey", "New Jersey", ["New Jersey", "Нью-Жерси", "Нью Жерси", "Newark", "Jersey City"], {
    cities: ["Newark", "Jersey City"],
  }),
  state("new-mexico", "New Mexico", ["New Mexico", "Нью-Мексико", "Нью Мексико", "Albuquerque", "Santa Fe"]),
  state("new-york", "New York", [
    "New York",
    "Нью-Йорк",
    "Нью Йорк",
    "NYC",
    "Brooklyn",
    "Бруклин",
    "Queens",
    "Manhattan",
    "Buffalo",
  ], { cities: ["New York", "Brooklyn"] }),
  state("north-carolina", "North Carolina", [
    "North Carolina",
    "Хойд Каролина",
    "Charlotte",
    "Шарлотт",
    "Raleigh",
  ], { cities: ["Charlotte", "Raleigh"] }),
  state("north-dakota", "North Dakota", ["North Dakota", "Хойд Дакота", "Fargo"]),
  state("ohio", "Ohio", ["Ohio", "Охайо", "Columbus", "Cleveland", "Кливленд", "Cincinnati", "Цинциннати"], {
    cities: ["Columbus", "Cleveland", "Cincinnati"],
  }),
  state("oklahoma", "Oklahoma", ["Oklahoma", "Оклахома", "Tulsa"], {
    cities: ["Oklahoma City", "Tulsa"],
  }),
  state("oregon", "Oregon", ["Oregon", "Орегон", "Portland", "Портланд"], {
    cities: ["Portland"],
  }),
  state("pennsylvania", "Pennsylvania", [
    "Pennsylvania",
    "Пенсильвани",
    "Philadelphia",
    "Филадельфи",
    "Pittsburgh",
  ], { cities: ["Philadelphia", "Pittsburgh"] }),
  state("rhode-island", "Rhode Island", ["Rhode Island", "Род-Айленд", "Providence"]),
  state("south-carolina", "South Carolina", ["South Carolina", "Өмнөд Каролина", "Charleston"]),
  state("south-dakota", "South Dakota", ["South Dakota", "Өмнөд Дакота", "Sioux Falls"]),
  state("tennessee", "Tennessee", ["Tennessee", "Теннесси", "Nashville", "Memphis"]),
  state("texas", "Texas", [
    "Texas",
    "Техас",
    "Houston",
    "Хьюстон",
    "Dallas",
    "Даллас",
    "Austin",
    "Остин",
    "San Antonio",
  ], { cities: ["Houston", "Dallas", "Austin", "San Antonio"] }),
  state("utah", "Utah", ["Utah", "Юта", "Salt Lake City", "Солт-Лейк", "Солт Лейк"], {
    cities: ["Salt Lake City"],
  }),
  state("vermont", "Vermont", ["Vermont", "Вермонт", "Burlington"]),
  state("virginia", "Virginia", [
    term("Virginia", { notPrecededBy: ["West"] }),
    term("Виржиниа", { notPrecededBy: ["Баруун"] }),
    "Arlington",
    "Арлингтон",
    "Alexandria",
    "Fairfax",
    "Richmond",
  ], { cities: ["Arlington", "Alexandria"] }),
  state("washington", "Washington", [
    term("Washington", { notFollowedBy: ["D.C.", "DC", "Ди Си"] }),
    term("Вашингтон", { notFollowedBy: ["Ди Си", "D.C.", "DC"] }),
    "Seattle",
    "Сиэтл",
    "Bellevue",
    "Tacoma",
    "Spokane",
  ], { cities: ["Seattle", "Bellevue"] }),
  state("west-virginia", "West Virginia", ["West Virginia", "Баруун Виржиниа"]),
  state("wisconsin", "Wisconsin", ["Wisconsin", "Висконсин", "Milwaukee", "Madison"]),
  state("wyoming", "Wyoming", ["Wyoming", "Вайоминг", "Cheyenne"]),
];

function state(slug, name, terms, extra = {}) {
  return {
    slug,
    name,
    cities: extra.cities || [],
    aliases: extra.aliases || [],
    terms: terms.map((item) => (typeof item === "string" ? term(item) : item)),
  };
}

const BY_SLUG = new Map();
for (const place of US_STATES) {
  BY_SLUG.set(place.slug, place);
  for (const alias of place.aliases) BY_SLUG.set(alias, place);
}

export function findState(slug) {
  if (!slug) return null;
  return BY_SLUG.get(String(slug).trim().toLowerCase()) || null;
}

export function articlePlaceText(article) {
  return [article?.title, article?.summary, article?.content, articleTagsText(article)]
    .filter(Boolean)
    .join("\n");
}

export function articleMatchesState(article, place) {
  const statePlace = typeof place === "string" ? findState(place) : place;
  if (!statePlace) return false;
  const text = articlePlaceText(article);
  return statePlace.terms.some((item) =>
    textHasTerm(text, item.text, {
      notFollowedBy: item.notFollowedBy,
      notPrecededBy: item.notPrecededBy,
    })
  );
}

export function articlesForState(articles, slug) {
  const place = findState(slug);
  if (!place) return [];
  return (Array.isArray(articles) ? articles : []).filter(
    (article) => article?.slug && articleMatchesState(article, place)
  );
}

export function statesWithArticles(articles) {
  const list = Array.isArray(articles) ? articles : [];
  return US_STATES.map((place) => ({
    slug: place.slug,
    name: place.name,
    cities: place.cities,
    count: list.filter((article) => article?.slug && articleMatchesState(article, place)).length,
  }))
    .filter((place) => place.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function stateDescription(place) {
  if (!place) return "";
  const cities = (place.cities || []).slice(0, 3);
  if (!cities.length) return `${place.name} мужийг дурдсан мэдээ.`;
  if (place.slug === "district-of-columbia") {
    return "Washington, D.C. хотыг дурдсан мэдээ.";
  }
  return `${place.name} муж. ${cities.join(", ")} зэрэг хотыг дурдсан мэдээ.`;
}
