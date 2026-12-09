import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  HOME_TIME_ZONE,
  articleDateKey,
  calendarDateInTimeZone,
  selectHomeArticles,
} from "./homeNews.js";

function article(slug, date, extra = {}) {
  return { slug, title: slug, date, ...extra };
}

describe("Denver calendar days", () => {
  it("uses America/Denver", () => {
    assert.equal(HOME_TIME_ZONE, "America/Denver");
  });

  it("keeps a date-only field as that calendar day", () => {
    assert.equal(articleDateKey("2026-12-09"), "2026-12-09");
    assert.equal(articleDateKey(" 2026-12-08 "), "2026-12-08");
  });

  it("reads a timestamp in Denver, including the winter offset", () => {
    assert.equal(
      calendarDateInTimeZone("2026-12-09T06:30:00.000Z"),
      "2026-12-08"
    );
    assert.equal(
      calendarDateInTimeZone("2026-12-09T07:00:00.000Z"),
      "2026-12-09"
    );
    assert.equal(articleDateKey("2026-12-09T06:30:00.000Z"), "2026-12-08");
  });

  it("reads a timestamp in Denver during daylight saving time", () => {
    assert.equal(
      calendarDateInTimeZone("2026-07-16T05:30:00.000Z"),
      "2026-07-15"
    );
    assert.equal(
      calendarDateInTimeZone("2026-07-16T06:00:00.000Z"),
      "2026-07-16"
    );
  });
});

describe("selectHomeArticles", () => {
  const now = "2026-12-09T18:00:00.000Z";

  it("keeps today and yesterday and drops older news", () => {
    const items = [
      article("today", "2026-12-09"),
      article("yesterday", "2026-12-08"),
      article("older", "2026-12-07"),
      article("july", "2026-07-16"),
    ];
    assert.deepEqual(
      selectHomeArticles(items, now).map((item) => item.slug),
      ["today", "yesterday"]
    );
  });

  it("just after Denver midnight, yesterday is the previous Denver day", () => {
    const items = [
      article("denver-today", "2026-12-09"),
      article("denver-yesterday", "2026-12-08"),
      article("two-days", "2026-12-07"),
    ];
    assert.deepEqual(
      selectHomeArticles(items, "2026-12-09T07:30:00.000Z").map((item) => item.slug),
      ["denver-today", "denver-yesterday"]
    );
    assert.deepEqual(
      selectHomeArticles(items, "2026-12-09T06:30:00.000Z").map((item) => item.slug),
      ["denver-yesterday", "two-days"]
    );
  });

  it("falls back to the newest day when today and yesterday are empty", () => {
    const items = [
      article("dec1-a", "2026-12-01"),
      article("dec1-b", "2026-12-01"),
      article("nov30", "2026-11-30"),
    ];
    assert.deepEqual(
      selectHomeArticles(items, now).map((item) => item.slug),
      ["dec1-a", "dec1-b"]
    );
  });

  it("keeps an active pin even when that article is older", () => {
    const items = [
      article("today", "2026-12-09"),
      article("yesterday", "2026-12-08"),
      article("pinned", "2026-11-02", {
        featuredUntil: "2026-12-20T00:00:00.000Z",
        featuredAt: "2026-12-09T12:00:00.000Z",
      }),
    ];
    const selected = selectHomeArticles(items, now);
    assert.equal(selected[0].slug, "pinned");
    assert.deepEqual(
      selected.map((item) => item.slug),
      ["pinned", "today", "yesterday"]
    );
  });

  it("does not keep an expired pin", () => {
    const items = [
      article("today", "2026-12-09"),
      article("expired", "2026-11-02", {
        featuredUntil: "2026-12-09T18:00:00.000Z",
        featuredAt: "2026-12-09T12:00:00.000Z",
      }),
    ];
    assert.deepEqual(
      selectHomeArticles(items, now).map((item) => item.slug),
      ["today"]
    );
  });

  it("returns every article when none has a usable date, and nothing for an empty list", () => {
    assert.deepEqual(selectHomeArticles(null, now), []);
    assert.deepEqual(selectHomeArticles([], now), []);
    const undated = [article("a", ""), article("b", null)];
    assert.deepEqual(
      selectHomeArticles(undated, now).map((item) => item.slug),
      ["a", "b"]
    );
  });
});
