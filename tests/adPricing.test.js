import assert from "node:assert/strict";
import test from "node:test";
import {
  ADVERTISE_INTRO,
  ADS_INBOX,
  ESTIMATE_NOTE,
  LABEL_NOTE,
  MNT_PER_USD,
  SUCCESS_MESSAGE,
  buildMailto,
  buildQuote,
  formatPrice,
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

test("quote multiplies days and one-off quantities, then rounds the total", () => {
  const quote = buildQuote([
    { id: "banner-970", quantity: 2 },
    { id: "sidebar-300-250", quantity: 1 },
    { id: "stream", quantity: 2 },
    { id: "fb-story", quantity: 1 },
  ]);

  assert.equal(quote.ok, true);
  assert.equal(quote.lines[0].totalMnt, 1200000);
  assert.equal(quote.lines[1].totalMnt, 200000);
  assert.equal(quote.lines[2].totalMnt, 1200000);
  assert.equal(quote.lines[3].totalMnt, 220000);
  assert.equal(quote.totalMnt, 2820000);
  assert.equal(quote.totalUsd, 783);
  assert.equal(formatPrice(quote.totalMnt), "2,820,000₮ (~$783)");
  assert.equal(usdFromMnt(200000) * 3, 168);
});

test("quote rejects an empty selection, unknown ids, and counts below 1", () => {
  assert.equal(buildQuote([]).ok, false);
  assert.equal(buildQuote([{ id: "missing", quantity: 1 }]).ok, false);
  assert.equal(buildQuote([{ id: "banner-728", quantity: 0 }]).ok, false);
  assert.equal(buildQuote([{ id: "banner-728", quantity: 1.5 }]).ok, false);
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
  assert.match(decodeURIComponent(url.searchParams.get("body")), /1,200,000₮ \(~\$333\)/);
  assert.match(decodeURIComponent(url.searchParams.get("body")), /330,000₮ \(~\$92\)/);
  assert.match(decodeURIComponent(url.searchParams.get("body")), /Нийт: 1,530,000₮ \(~\$425\)/);
  assert.match(decodeURIComponent(url.searchParams.get("body")), /Бат/);
  assert.equal(quote.totalMnt, 1530000);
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
    "Хүсэлт тань хүлээн авлаа. Бид туулах өдрийн дотор тантай холбогдоно."
  );
});
