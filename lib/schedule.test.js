import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  denverLocalToIso,
  denverPartsFromIso,
  denverToday,
  filterPublicNews,
  formatScheduleLabel,
  isScheduled,
  toNewsPayload,
} from "./schedule.js";

describe("Denver publish time", () => {
  it("converts winter and summer wall time to UTC", () => {
    assert.equal(
      denverLocalToIso("2026-12-07T15:30"),
      "2026-12-07T22:30:00.000Z"
    );
    assert.equal(
      denverLocalToIso("2026-07-07T15:30"),
      "2026-07-07T21:30:00.000Z"
    );
  });

  it("round-trips an instant back to the Denver date and time", () => {
    const iso = denverLocalToIso("2026-12-08T09:05");
    assert.deepEqual(denverPartsFromIso(iso), {
      date: "2026-12-08",
      time: "09:05",
    });
  });

  it("rejects the spring-forward gap", () => {
    assert.throws(
      () => denverLocalToIso("2026-03-08T02:30"),
      /Денверт байхгүй/
    );
  });

  it("uses the Denver calendar day as today", () => {
    assert.equal(denverToday("2026-12-07T05:30:00.000Z"), "2026-12-06");
    assert.equal(denverToday("2026-12-07T07:00:00.000Z"), "2026-12-07");
  });
});

describe("schedule visibility", () => {
  const now = Date.parse("2026-12-07T18:00:00.000Z");

  it("treats missing and past times as already public", () => {
    assert.equal(isScheduled({ date: "2026-12-01" }, now), false);
    assert.equal(isScheduled({ publishAt: null }, now), false);
    assert.equal(isScheduled({ publishAt: "2026-12-07T18:00:00.000Z" }, now), false);
    assert.deepEqual(
      filterPublicNews(
        [
          { slug: "old" },
          { slug: "due", publishAt: "2026-12-07T17:00:00.000Z" },
          { slug: "later", publishAt: "2026-12-07T19:00:00.000Z" },
        ],
        now
      ).map((item) => item.slug),
      ["old", "due"]
    );
  });

  it("publishes immediately when no time is set, and schedules a future Denver time", () => {
    const immediate = toNewsPayload(
      { title: "Одоо", date: "2026-12-01", publishTime: "" },
      now
    );
    assert.equal(immediate.publishAt, null);
    assert.equal(immediate.date, "2026-12-01");
    assert.equal("publishTime" in immediate, false);

    const scheduled = toNewsPayload(
      { title: "Дараа", date: "2026-12-08", publishTime: "09:00" },
      now
    );
    assert.equal(scheduled.publishAt, "2026-12-08T16:00:00.000Z");
    assert.equal(isScheduled(scheduled, now), true);
    assert.equal(formatScheduleLabel(scheduled.publishAt), "2026 оны 12-р сарын 8, 09:00");
  });
});
