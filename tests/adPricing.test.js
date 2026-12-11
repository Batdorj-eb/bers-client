import assert from "node:assert/strict";
import test from "node:test";
import {
  AD_PRODUCTS,
  ADVERTISE_INTRO,
  ADS_INBOX,
  BANNER_PRICE_NOTE,
  ESTIMATE_NOTE,
  LABEL_NOTE,
  MNT_PER_USD,
  SUCCESS_MESSAGE,
  buildMailto,
  buildQuote,
  formatPrice,
  lineUnitLabel,
  normalizeQuantity,
  renderAdvertiseEmail,
  usdFromMnt,
} from "../lib/adPricing.js";

test("USD rate is the single owner constant", () => {
  assert.equal(MNT_PER_USD, 3600);
  assert.equal(usdFromMnt(3600), 1);
  assert.equal(usdFromMnt(1800), 1);
  assert.equal(usdFromMnt(1799), 0);
});

test("unit prices format MNT and whole-dollar USD", () => {
  assert.equal(formatPrice(600000), "600,000₮ (~$167)");
  assert.equal(formatPrice(400000), "400,000₮ (~$111)");
  assert.equal(formatPrice(200000), "200,000₮ (~$56)");
  assert.equal(formatPrice(1200000), "1,200,000₮ (~$333)");
  assert.equal(formatPrice(220000), "220,000₮ (~$61)");
  assert.equal(formatPrice(110000), "110,000₮ (~$31)");
  assert.equal(formatPrice(330000), "330,000₮ (~$92)");
});

test("banner list prices stay the same and cover 10 days", () => {
  const banners = AD_PRODUCTS.filter((item) => item.group === "web");
  assert.deepEqual(
    banners.map((item) => [item.id, item.priceMnt, item.period, item.dayStep]),
    [
      ["banner-970", 600000, "10 хоног", 10],
      ["banner-728", 400000, "10 хоног", 10],
      ["sidebar-300-250", 200000, "10 хоног", 10],
      ["sidebar-300-600", 200000, "10 хоног", 10],
    ]
  );
  assert.equal(BANNER_PRICE_NOTE, "Үнэ нь 10 хоногийн үнэ.");

  const featured = AD_PRODUCTS.find((item) => item.id === "featured");
  const stream = AD_PRODUCTS.find((item) => item.id === "stream");
  const story = AD_PRODUCTS.find((item) => item.id === "fb-story");
  assert.equal(featured.period, "өдөр");
  assert.equal(featured.dayStep, undefined);
  assert.equal(featured.priceMnt, 1200000);
  assert.equal(stream.period, "нэг удаа");
  assert.equal(stream.priceMnt, 600000);
  assert.equal(story.period, "24 цаг");
  assert.equal(story.priceMnt, 220000);
});

test("banner duration steps by 10 days and other slots keep their own units", () => {
  const quote = buildQuote([
    { id: "banner-970", quantity: 20 },
    { id: "sidebar-300-250", quantity: 10 },
    { id: "stream", quantity: 2 },
    { id: "fb-story", quantity: 1 },
  ]);

  assert.equal(quote.ok, true);
  assert.equal(quote.lines[0].quantity, 20);
  assert.equal(quote.lines[0].dayStep, 10);
  assert.equal(quote.lines[0].totalMnt, 1200000);
  assert.equal(lineUnitLabel(quote.lines[0]), "хоног");
  assert.equal(quote.lines[1].quantity, 10);
  assert.equal(quote.lines[1].totalMnt, 200000);
  assert.equal(quote.lines[2].totalMnt, 1200000);
  assert.equal(lineUnitLabel(quote.lines[2]), "ш");
  assert.equal(quote.lines[3].totalMnt, 220000);
  assert.equal(quote.totalMnt, 2820000);
  assert.equal(quote.totalUsd, 783);
  assert.equal(formatPrice(quote.totalMnt), "2,820,000₮ (~$783)");
  assert.equal(usdFromMnt(200000) * 3, 168);

  const thirty = buildQuote([{ id: "banner-728", quantity: 30 }]);
  assert.equal(thirty.ok, true);
  assert.equal(thirty.lines[0].totalMnt, 1200000);
  assert.equal(thirty.lines[0].quantity, 30);

  const featured = buildQuote([{ id: "featured", quantity: 2 }]);
  assert.equal(featured.ok, true);
  assert.equal(featured.lines[0].quantity, 2);
  assert.equal(featured.lines[0].totalMnt, 2400000);
  assert.equal(lineUnitLabel(featured.lines[0]), "өдөр");

  assert.equal(normalizeQuantity(15, { dayStep: 10 }), 20);
  assert.equal(normalizeQuantity(10, { dayStep: 10 }), 10);
  assert.equal(normalizeQuantity(365, { dayStep: 10 }), 360);
  assert.equal(normalizeQuantity("", { dayStep: 10 }), 10);
  assert.equal(normalizeQuantity(2), 2);
  assert.equal(normalizeQuantity(400), 365);
});

test("quote rejects an empty selection, unknown ids, and counts below 1", () => {
  assert.equal(buildQuote([]).ok, false);
  assert.equal(buildQuote([{ id: "missing", quantity: 1 }]).ok, false);
  assert.equal(buildQuote([{ id: "banner-728", quantity: 0 }]).ok, false);
  assert.equal(buildQuote([{ id: "banner-728", quantity: 1.5 }]).ok, false);
  assert.equal(buildQuote([{ id: "banner-970", quantity: 2 }]).ok, false);
  assert.equal(buildQuote([{ id: "banner-970", quantity: 15 }]).ok, false);
  assert.equal(buildQuote([{ id: "banner-970", quantity: 370 }]).ok, false);
  assert.equal(buildQuote([{ id: "featured", quantity: 2 }]).ok, true);
  assert.equal(
    buildQuote([
      { id: "fb-pin", quantity: 1 },
      { id: "fb-pin", quantity: 2 },
    ]).ok,
    false
  );
});

test("mailto carries the full quote with USD and the inbox address", () => {
  const quote = buildQuote([
    { id: "featured", quantity: 1 },
    { id: "fb-post", quantity: 1 },
  ]);
  const contact = {
    name: "Бат",
    organization: "Жишээ ХХК",
    email: "bat@example.com",
    phone: "+1 720 257 2799",
    web: "",
    startDate: "2026-12-20",
    materials: "yes",
    note: "Өглөө",
  };
  const href = buildMailto(contact, quote);
  const url = new URL(href);

  assert.equal(url.protocol, "mailto:");
  assert.equal(url.pathname, ADS_INBOX);
  const body = decodeURIComponent(url.searchParams.get("body"));
  assert.match(body, /Онцлох мэдээ \(1 өдөр\): 1,200,000₮ \(~\$333\)/);
  assert.match(body, /330,000₮ \(~\$92\)/);
  assert.match(body, /Нийт: 1,530,000₮ \(~\$425\)/);
  assert.match(decodeURIComponent(url.searchParams.get("body")), /Бат/);
  assert.equal(quote.totalMnt, 1530000);
});

test("banner inquiry email states total days and the matching price", () => {
  const quote = buildQuote([
    { id: "banner-970", quantity: 10 },
    { id: "banner-728", quantity: 30 },
    { id: "fb-pin", quantity: 1 },
  ]);
  const contact = {
    name: "Сараа",
    organization: "Жишээ ХХК",
    email: "saraa@example.com",
    phone: "+1 720 257 2799",
    web: "",
    startDate: "2026-12-20",
    materials: "no",
    note: "",
  };
  const body = renderAdvertiseEmail(contact, quote);

  assert.equal(quote.totalMnt, 600000 + 1200000 + 110000);
  assert.match(body, /Том баннер \(970×90, 10 хоног\): 600,000₮ \(~\$167\)/);
  assert.match(body, /Дээд баннер \(728×90, 30 хоног\): 1,200,000₮ \(~\$333\)/);
  assert.match(body, /Пин \(1 ш\): 110,000₮ \(~\$31\)/);
  assert.match(body, /Нийт: 1,910,000₮ \(~\$531\)/);
  assert.doesNotMatch(body, /өдөр/);
});

test("public copy stays the owner text", () => {
  assert.equal(
    ADVERTISE_INTRO,
    "Bers.mn нь АНУ-д амьдарч буй Монголчуудад зориулсан цорын ганц мэдээллийн цахим хэвлэл, албан ёсны эх сурвалжийн мэдээлэл түгээдэг."
  );
  assert.equal(
    ESTIMATE_NOTE,
    "Энэ нь урьдчилсан тооцоо бөгөөд эцсийн үнийг бид тантай холбогдон баталгаажуулна."
  );
  assert.match(LABEL_NOTE, /«Зар»/);
  assert.match(LABEL_NOTE, /«Ивээн тэтгэгч»/);
  assert.equal(
    SUCCESS_MESSAGE,
    "Таны хүсэлтийг хүлээн авлаа. Бид 24 цагийн дотор тантай холбогдоно."
  );
});
