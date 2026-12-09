import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  countWords,
  formatAdminViewCount,
  formatReadTime,
  formatRelativeTime,
  readTimeMinutes,
  readViewCount,
  shouldCountView,
  viewDay,
  viewStorageKey,
} from "./articleMeta.js";

const NOW = Date.parse("2026-12-09T18:00:00.000Z");

function words(count) {
  return Array.from({ length: count }, () => "үг").join(" ");
}

describe("formatRelativeTime", () => {
  it("says өнөөдөр for a date-only story published today", () => {
    assert.equal(formatRelativeTime({ date: "2026-12-09" }, NOW), "өнөөдөр");
  });

  it("says өчигдөр for yesterday and keeps an older calendar date", () => {
    assert.equal(formatRelativeTime({ date: "2026-12-08" }, NOW), "өчигдөр");
    assert.equal(formatRelativeTime({ date: "2026-07-18" }, NOW), "2026-07-18");
  });

  it("does not invent hours from a date that has no clock time", () => {
    const label = formatRelativeTime({ date: "2026-12-09" }, NOW);
    assert.equal(label.includes("цагийн"), false);
    assert.equal(label.includes("минутын"), false);
  });

  it("uses a real timestamp on the same editorial day", () => {
    assert.equal(
      formatRelativeTime(
        { date: "2026-12-09", createdAt: "2026-12-09T17:55:00.000Z" },
        NOW
      ),
      "5 минутын өмнө"
    );
    assert.equal(
      formatRelativeTime(
        { date: "2026-12-09", publishedAt: "2026-12-09T15:00:00.000Z" },
        NOW
      ),
      "3 цагийн өмнө"
    );
    assert.equal(
      formatRelativeTime(
        { date: "2026-12-09", createdAt: "2026-12-09T17:59:30.000Z" },
        NOW
      ),
      "саяхан"
    );
    assert.equal(
      formatRelativeTime(
        { date: "2026-12-09", createdAt: "2026-12-09T16:30:00.000Z" },
        NOW
      ),
      "1 цагийн өмнө"
    );
  });

  it("says өчигдөр once a real timestamp is a day old", () => {
    assert.equal(
      formatRelativeTime(
        { date: "2026-12-08", createdAt: "2026-12-08T12:00:00.000Z" },
        NOW
      ),
      "өчигдөр"
    );
  });

  it("ignores a fresh timestamp when the editorial date is older", () => {
    assert.equal(
      formatRelativeTime(
        { date: "2026-07-18", createdAt: "2026-12-09T17:55:00.000Z" },
        NOW
      ),
      "2026-07-18"
    );
  });

  it("uses the Denver calendar day, not UTC", () => {
    const lateUtc = Date.parse("2026-12-09T06:30:00.000Z");
    assert.equal(formatRelativeTime({ date: "2026-12-08" }, lateUtc), "өнөөдөр");
    assert.equal(formatRelativeTime({ date: "2026-12-09" }, lateUtc), "2026-12-09");
  });

  it("returns nothing when there is no date", () => {
    assert.equal(formatRelativeTime({}, NOW), "");
  });
});

describe("read time", () => {
  it("counts Mongolian words and estimates 200 words per minute", () => {
    assert.equal(countWords("Нью Йорк хотын зөвлөл"), 4);
    assert.equal(readTimeMinutes({ content: words(200) }), 1);
    assert.equal(readTimeMinutes({ content: words(360) }), 2);
    assert.equal(readTimeMinutes({ content: words(500) }), 3);
    assert.equal(formatReadTime({ content: words(500) }), "~3 мин уншина");
  });

  it("uses the summary only when the body is empty", () => {
    assert.equal(formatReadTime({ content: "   ", summary: words(40) }), "~1 мин уншина");
    assert.equal(formatReadTime({ content: "", summary: "" }), "");
  });

  it("does not add the summary on top of the body", () => {
    assert.equal(
      readTimeMinutes({ content: words(200), summary: words(200) }),
      1
    );
  });
});

describe("admin view counts", () => {
  it("keeps the exact integer and stays empty when the API has no count", () => {
    assert.equal(readViewCount({}), null);
    assert.equal(readViewCount({ views: 12.5 }), null);
    assert.equal(readViewCount({ views: "1200" }), 1200);
    assert.equal(formatAdminViewCount({}), null);
    assert.equal(formatAdminViewCount({ views: 0 }), "0");
    assert.equal(formatAdminViewCount({ views: 42 }), "42");
    assert.equal(formatAdminViewCount({ views: 1200 }), "1200");
    assert.equal(formatAdminViewCount({ viewCount: "99" }), "99");
  });
});

describe("view dedupe", () => {
  it("counts a normal browser and skips bots and webdrivers", () => {
    assert.equal(
      shouldCountView({
        userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0.0.0",
      }),
      true
    );
    assert.equal(
      shouldCountView({ userAgent: "Mozilla/5.0 (compatible; Googlebot/2.1)" }),
      false
    );
    assert.equal(shouldCountView({ userAgent: "curl/8.0" }), false);
    assert.equal(shouldCountView({ userAgent: "HeadlessChrome" }), false);
    assert.equal(shouldCountView({ userAgent: "", webdriver: false }), false);
    assert.equal(
      shouldCountView({ userAgent: "Mozilla/5.0", webdriver: true }),
      false
    );
  });

  it("keys one browser view per article per Denver day", () => {
    const day = viewDay(NOW);
    assert.equal(day, "2026-12-09");
    assert.equal(viewStorageKey("nyc-hotline", day), "bers-view:nyc-hotline:2026-12-09");
    assert.equal(viewDay(Date.parse("2026-12-09T06:30:00.000Z")), "2026-12-08");
  });
});
