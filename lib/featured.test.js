import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_FEATURE_DAYS,
  FEATURE_UNSUPPORTED_MESSAGE,
  arrangeHomeNews,
  featureUntilFromChoice,
  featureWasSaved,
  formatFeatureUntil,
  isFeaturedActive,
  messageForFeatureError,
  pickFeaturedArticle,
} from "./featured.js";

const NOW = Date.parse("2026-12-04T12:00:00.000Z");

function article(slug, extra = {}) {
  return { slug, title: slug, date: "2026-12-01", ...extra };
}

describe("arrangeHomeNews", () => {
  it("keeps the first article when nothing is pinned", () => {
    const items = [article("newest"), article("older")];
    const { featured, rest } = arrangeHomeNews(items, NOW);
    assert.equal(featured.slug, "newest");
    assert.deepEqual(rest.map((item) => item.slug), ["older"]);
  });

  it("promotes an older active pin and does not repeat it in the list", () => {
    const items = [
      article("newest", { date: "2026-12-03" }),
      article("older", {
        date: "2026-11-02",
        featuredUntil: "2026-12-06T12:00:00.000Z",
        featuredAt: "2026-12-04T08:00:00.000Z",
      }),
    ];
    const { featured, rest } = arrangeHomeNews(items, NOW);
    assert.equal(featured.slug, "older");
    assert.deepEqual(rest.map((item) => item.slug), ["newest"]);
  });

  it("ignores expired, empty, and unparseable pins", () => {
    const items = [
      article("newest"),
      article("expired", {
        featuredUntil: "2026-12-04T12:00:00.000Z",
        featuredAt: "2026-12-04T11:00:00.000Z",
      }),
      article("blank", { featuredUntil: "  ", featuredAt: "2026-12-04T11:00:00.000Z" }),
      article("junk", { featuredUntil: "маргааш", featuredAt: "2026-12-04T11:00:00.000Z" }),
      article("number", { featuredUntil: 1_700_000_000_000 }),
    ];
    const { featured } = arrangeHomeNews(items, NOW);
    assert.equal(featured.slug, "newest");
    assert.equal(isFeaturedActive(items[1], NOW), false);
  });

  it("lets the most recently pinned active article win", () => {
    const items = [
      article("newest"),
      article("longer-until", {
        featuredUntil: "2026-12-20T00:00:00.000Z",
        featuredAt: "2026-12-01T00:00:00.000Z",
      }),
      article("pinned-later", {
        featuredUntil: "2026-12-05T00:00:00.000Z",
        featuredAt: "2026-12-04T00:00:00.000Z",
      }),
    ];
    const { featured, rest } = arrangeHomeNews(items, NOW);
    assert.equal(featured.slug, "pinned-later");
    assert.deepEqual(
      rest.map((item) => item.slug),
      ["newest", "longer-until"]
    );
  });

  it("skips a newer pin that has already expired", () => {
    const items = [
      article("newest"),
      article("still", {
        featuredUntil: "2026-12-08T00:00:00.000Z",
        featuredAt: "2026-12-01T00:00:00.000Z",
      }),
      article("just-expired", {
        featuredUntil: "2026-12-04T11:00:00.000Z",
        featuredAt: "2026-12-04T10:00:00.000Z",
      }),
    ];
    assert.equal(pickFeaturedArticle(items, NOW).slug, "still");
  });

  it("returns an empty hero for an empty list and ignores null rows", () => {
    assert.deepEqual(arrangeHomeNews(null, NOW), { featured: null, rest: [] });
    const { featured } = arrangeHomeNews([null, article("only")], NOW);
    assert.equal(featured.slug, "only");
  });
});

describe("featureUntilFromChoice", () => {
  it("defaults to two days from now", () => {
    const now = new Date("2026-12-04T00:00:00.000Z");
    assert.equal(DEFAULT_FEATURE_DAYS, 2);
    assert.equal(
      featureUntilFromChoice({ now }),
      "2026-12-06T00:00:00.000Z"
    );
    assert.equal(
      featureUntilFromChoice({ mode: "days", days: 99, now }),
      "2026-12-06T00:00:00.000Z"
    );
  });

  it("accepts 1, 3, and 7 day spans", () => {
    const now = new Date("2026-12-04T00:00:00.000Z");
    assert.equal(
      featureUntilFromChoice({ mode: "days", days: 1, now }),
      "2026-12-05T00:00:00.000Z"
    );
    assert.equal(
      featureUntilFromChoice({ mode: "days", days: 7, now }),
      "2026-12-11T00:00:00.000Z"
    );
  });

  it("ends a chosen calendar day at 23:59:59 local time", () => {
    const now = new Date(2026, 11, 4, 15, 0, 0);
    const iso = featureUntilFromChoice({
      mode: "date",
      endDate: "2026-12-10",
      now,
    });
    const end = new Date(iso);
    assert.equal(end.getFullYear(), 2026);
    assert.equal(end.getMonth(), 11);
    assert.equal(end.getDate(), 10);
    assert.equal(end.getHours(), 23);
    assert.equal(end.getMinutes(), 59);
    assert.equal(end.getSeconds(), 59);
  });

  it("rejects a missing or past end date", () => {
    const now = new Date(2026, 11, 4, 12, 0, 0);
    assert.throws(
      () => featureUntilFromChoice({ mode: "date", endDate: "", now }),
      /Дуусах огноо сонгоно уу/
    );
    assert.throws(
      () => featureUntilFromChoice({ mode: "date", endDate: "2020-01-01", now }),
      /өнгөрсөн/
    );
  });
});

describe("featureWasSaved", () => {
  it("requires the server to echo featuredUntil", () => {
    assert.equal(featureWasSaved({ title: "same" }, "2026-12-06T00:00:00.000Z"), false);
    assert.equal(featureWasSaved(null, null), false);
    assert.equal(
      featureWasSaved(
        { featuredUntil: "2026-12-06T00:00:00.000Z" },
        "2026-12-06T00:00:00.000Z"
      ),
      true
    );
    assert.equal(
      featureWasSaved({ featuredUntil: "2026-12-06T00:00:03.000Z" }, "2026-12-06T00:00:00.000Z"),
      false
    );
  });

  it("treats null as an unpin only when the key is present", () => {
    assert.equal(featureWasSaved({ featuredUntil: null }, null), true);
    assert.equal(featureWasSaved({ featuredUntil: "" }, null), true);
    assert.equal(featureWasSaved({}, null), false);
  });
});

describe("errors and labels", () => {
  it("does not claim a failed pin changed the article", () => {
    assert.equal(messageForFeatureError({ status: 404 }), FEATURE_UNSUPPORTED_MESSAGE);
    assert.match(messageForFeatureError({ status: 401 }), /өөрчлөөгүй/);
    assert.match(messageForFeatureError({ status: 500 }), /өөрчлөөгүй/);
    assert.equal(messageForFeatureError(new Error("network")), FEATURE_UNSUPPORTED_MESSAGE);
  });

  it("formats a real timestamp in Mongolian and ignores junk", () => {
    assert.equal(formatFeatureUntil("not-a-date"), "");
    assert.equal(
      formatFeatureUntil("2026-12-06T08:00:00.000Z", { timeZone: "UTC" }),
      "2026 оны 12-р сарын 6, 08:00"
    );
  });
});
