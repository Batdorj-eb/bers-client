/** Owner-set ad rates. Edit prices here. USD uses MNT_PER_USD only. */

export const MNT_PER_USD = 3600;
export const ADS_INBOX = "bersmn@gmail.com";
export const MAX_QUANTITY = 365;

export const ADVERTISE_INTRO =
  "Bers.mn нь АНУ-д амьдарч буй Монголчуудад зориулсан цорын ганц мэдээллийн цахим хэвлэл, албан ёсны эх сурвалжийн мэдээлэл түгээдэг.";

export const ESTIMATE_NOTE =
  "Энэ нь урьдчилсан тооцоо бөгөөд эцсийн үнийг бид тантай холбогдон баталгаажуулна.";

export const LABEL_NOTE =
  "Зар нь «Зар» эсвэл «Ивээн тэтгэгч» гэсэн тэмдэглэгээтэй гарч, редакцын материалаас тусдаа байна.";

export const SUCCESS_MESSAGE =
  "Хүсэлт тань хүлээн авлаа. Бид туулах өдрийн дотор тантай холбогдоно.";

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
    period: "өдөр",
    billing: "day",
    priceMnt: 600000,
  },
  {
    id: "banner-728",
    group: "web",
    name: "Дээд баннер",
    detail: "",
    size: "728×90",
    period: "өдөр",
    billing: "day",
    priceMnt: 400000,
  },
  {
    id: "sidebar-300-250",
    group: "web",
    name: "Sidebar баннер",
    detail: "",
    size: "300×250",
    period: "өдөр",
    billing: "day",
    priceMnt: 200000,
  },
  {
    id: "sidebar-300-600",
    group: "web",
    name: "Sidebar баннер",
    detail: "",
    size: "300×600",
    period: "өдөр",
    billing: "day",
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

export function normalizeQuantity(value) {
  const n = Math.floor(Number(value));
  if (!Number.isInteger(n) || n < 1) return 1;
  if (n > MAX_QUANTITY) return MAX_QUANTITY;
  return n;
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

    const quantity = raw.quantity;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      return { ok: false, error: "Сонголтын тоо буруу байна." };
    }

    const group = AD_GROUPS.find((item) => item.id === product.group);
    const totalMnt = product.priceMnt * quantity;
    lines.push({
      id: product.id,
      name: product.name,
      detail: product.detail,
      size: product.size,
      period: product.period,
      billing: product.billing,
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
  return line.billing === "day" ? "өдөр" : "ш";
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
