/** Owner-set ad rates. Banner list prices are for 10 days. USD uses MNT_PER_USD only. */

export const MNT_PER_USD = 3600;
export const ADS_INBOX = "bersmn@gmail.com";
export const MAX_QUANTITY = 365;
export const BANNER_DAY_STEP = 10;

export const BANNER_PRICE_NOTE = "Үнэ нь 10 хоногийн үнэ.";

export const ADVERTISE_INTRO =
  "Bers.mn нь АНУ-д амьдарч буй Монголчуудад зориулсан цорын ганц мэдээллийн цахим хэвлэл, албан ёсны эх сурвалжийн мэдээлэл түгээдэг.";

export const ESTIMATE_NOTE =
  "Энэ нь урьдчилсан тооцоо бөгөөд эцсийн үнийг бид тантай холбогдон баталгаажуулна.";

export const LABEL_NOTE =
  "Зар нь «Зар» эсвэл «Ивээн тэтгэгч» гэсэн тэмдэглэгээтэй гарч, редакцын материалаас тусдаа байна.";

export const SUCCESS_MESSAGE =
  "Таны хүсэлтийг хүлээн авлаа. Бид 24 цагийн дотор тантай холбогдоно.";

export const AD_GROUPS = [
  { id: "web", title: "Вэб баннер" },
  { id: "news", title: "Мэдээ" },
  { id: "facebook", title: "Facebook" },
];

export const AD_PRODUCTS = [
  {
    id: "banner-970",
    group: "web",
    name: "Том баннер",
    detail: "Агуулгын дунд",
    size: "970×90",
    period: "10 хоног",
    billing: "day",
    dayStep: BANNER_DAY_STEP,
    priceMnt: 600000,
  },
  {
    id: "banner-728",
    group: "web",
    name: "Дээд баннер",
    detail: "",
    size: "728×90",
    period: "10 хоног",
    billing: "day",
    dayStep: BANNER_DAY_STEP,
    priceMnt: 400000,
  },
  {
    id: "sidebar-300-250",
    group: "web",
    name: "Sidebar баннер",
    detail: "",
    size: "300×250",
    period: "10 хоног",
    billing: "day",
    dayStep: BANNER_DAY_STEP,
    priceMnt: 200000,
  },
  {
    id: "sidebar-300-600",
    group: "web",
    name: "Sidebar баннер",
    detail: "",
    size: "300×600",
    period: "10 хоног",
    billing: "day",
    dayStep: BANNER_DAY_STEP,
    priceMnt: 200000,
  },
  {
    id: "featured",
    group: "news",
    name: "Онцлох мэдээ",
    detail: "Нүүр, ганц байр",
    size: "—",
    period: "өдөр",
    billing: "day",
    priceMnt: 1200000,
  },
  {
    id: "stream",
    group: "news",
    name: "Урсгал мэдээ",
    detail: "",
    size: "—",
    period: "нэг удаа",
    billing: "once",
    priceMnt: 600000,
  },
  {
    id: "fb-story",
    group: "facebook",
    name: "Стори",
    detail: "",
    size: "—",
    period: "24 цаг",
    billing: "once",
    priceMnt: 220000,
  },
  {
    id: "fb-pin",
    group: "facebook",
    name: "Пин",
    detail: "Пэйж",
    size: "—",
    period: "24 цаг",
    billing: "once",
    priceMnt: 110000,
  },
  {
    id: "fb-post",
    group: "facebook",
    name: "Бичлэг, зураг, рийл",
    detail: "",
    size: "—",
    period: "нэг удаа",
    billing: "once",
    priceMnt: 330000,
  },
];

export function productsInGroup(groupId) {
  return AD_PRODUCTS.filter((item) => item.group === groupId);
}

export function usdFromMnt(mnt) {
  const amount = Number(mnt);
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount / MNT_PER_USD);
}

export function formatMnt(mnt) {
  const amount = Math.round(Number(mnt) || 0);
  const sign = amount < 0 ? "-" : "";
  return `${sign}${new Intl.NumberFormat("en-US").format(Math.abs(amount))}₮`;
}

export function formatUsd(usd) {
  const amount = Math.round(Number(usd) || 0);
  const sign = amount < 0 ? "-" : "";
  return `${sign}$${new Intl.NumberFormat("en-US").format(Math.abs(amount))}`;
}

/** Visible price: 600,000₮ (~$167). Spoken form adds ойролцоогоор. */
export function formatPrice(mnt) {
  return `${formatMnt(mnt)} (~${formatUsd(usdFromMnt(mnt))})`;
}

export function priceSpoken(mnt) {
  return `${formatMnt(mnt)}, ойролцоогоор ${formatUsd(usdFromMnt(mnt))}`;
}

export function dayStepOf(product) {
  const step = Math.floor(Number(product?.dayStep));
  if (!Number.isInteger(step) || step < 1) return 1;
  return step;
}

export function maxQuantityFor(product) {
  const step = dayStepOf(product);
  return Math.floor(MAX_QUANTITY / step) * step;
}

/** Days for banners (10, 20, 30…), days for other daily ads, count for one-off ads. */
export function normalizeQuantity(value, product) {
  const step = dayStepOf(product);
  const max = maxQuantityFor(product);
  const n = Math.floor(Number(value));
  if (!Number.isInteger(n)) return step;
  let snapped = Math.round(n / step) * step;
  if (snapped < step) snapped = step;
  if (snapped > max) snapped = max;
  return snapped;
}

export function lineTotalMnt(product, quantity) {
  return product.priceMnt * (quantity / dayStepOf(product));
}

export function buildQuote(selection) {
  if (!Array.isArray(selection) || selection.length === 0) {
    return { ok: false, error: "Дор хаяж нэг байршил сонгоно уу." };
  }
  if (selection.length > AD_PRODUCTS.length) {
    return { ok: false, error: "Сонголт буруу байна." };
  }

  const lines = [];
  const seen = new Set();

  for (const raw of selection) {
    if (!raw || typeof raw !== "object") {
      return { ok: false, error: "Сонголт буруу байна." };
    }
    const id = typeof raw.id === "string" ? raw.id : "";
    const product = AD_PRODUCTS.find((item) => item.id === id);
    if (!product || seen.has(id)) {
      return { ok: false, error: "Сонголт буруу байна." };
    }
    seen.add(id);

    const step = dayStepOf(product);
    const max = maxQuantityFor(product);
    const quantity = raw.quantity;
    if (
      !Number.isInteger(quantity) ||
      quantity < step ||
      quantity > max ||
      quantity % step !== 0
    ) {
      return { ok: false, error: "Сонголтын тоо буруу байна." };
    }

    const group = AD_GROUPS.find((item) => item.id === product.group);
    const totalMnt = lineTotalMnt(product, quantity);
    lines.push({
      id: product.id,
      name: product.name,
      detail: product.detail,
      size: product.size,
      period: product.period,
      billing: product.billing,
      dayStep: step,
      groupTitle: group?.title || "",
      quantity,
      unitPriceMnt: product.priceMnt,
      totalMnt,
    });
  }

  const totalMnt = lines.reduce((sum, line) => sum + line.totalMnt, 0);
  return {
    ok: true,
    lines,
    totalMnt,
    totalUsd: usdFromMnt(totalMnt),
  };
}

export function itemMeta(item) {
  const parts = [];
  if (item.size && item.size !== "—") parts.push(item.size);
  else if (item.detail) parts.push(item.detail);
  if (item.period) parts.push(item.period);
  return parts.join(" · ");
}

export function lineUnitLabel(line) {
  if (line.billing !== "day") return "ш";
  return dayStepOf(line) > 1 ? "хоног" : "өдөр";
}

function field(value) {
  const text = String(value ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .trim();
  return text || "—";
}

export function renderAdvertiseEmail(contact, quote) {
  const materials = contact.materials === "yes" ? "Байгаа" : "Байхгүй";
  const lines = quote.lines.map((line) => {
    const where = [line.groupTitle, line.name].filter(Boolean).join(" · ");
    const size = line.size && line.size !== "—" ? `${line.size}, ` : "";
    return `- ${where} (${size}${line.quantity} ${lineUnitLabel(line)}): ${formatPrice(line.totalMnt)}`;
  });

  return [
    "Зар сурталчилгааны хүсэлт",
    "",
    `Нэр: ${field(contact.name)}`,
    `Байгууллага: ${field(contact.organization)}`,
    `Имэйл: ${field(contact.email)}`,
    `Утас: ${field(contact.phone)}`,
    `Вэб / сошиал: ${field(contact.web)}`,
    `Эхлэх огноо: ${field(contact.startDate)}`,
    `Бэлэн материал: ${materials}`,
    `Тэмдэглэл: ${field(contact.note)}`,
    "",
    "Сонгосон:",
    ...lines,
    "",
    `Нийт: ${formatPrice(quote.totalMnt)}`,
    "",
    ESTIMATE_NOTE,
  ].join("\n");
}

export function buildMailto(contact, quote) {
  const subject = `Зар сурталчилгааны хүсэлт — ${field(contact.name)}`;
  const body = renderAdvertiseEmail(contact, quote);
  return `mailto:${ADS_INBOX}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
