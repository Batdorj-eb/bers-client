import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { articleLink, buildRssDocument, escapeXml, toRfc822 } from "./rss.js";

function parseRss(xml) {
  const script = `
import json, sys, xml.etree.ElementTree as ET
root = ET.fromstring(sys.stdin.read())
ns = {"media": "http://search.yahoo.com/mrss/", "atom": "http://www.w3.org/2005/Atom"}
channel = root.find("channel")
items = []
for item in channel.findall("item"):
    enclosure = item.find("enclosure")
    media = item.find("media:content", ns)
    items.append({
        "title": item.findtext("title"),
        "link": item.findtext("link"),
        "guid": item.findtext("guid"),
        "description": item.findtext("description"),
        "pubDate": item.findtext("pubDate"),
        "enclosure": None if enclosure is None else dict(enclosure.attrib),
        "media": None if media is None else dict(media.attrib),
    })
print(json.dumps({
    "version": root.attrib.get("version"),
    "title": channel.findtext("title"),
    "items": items,
}))
`;
  const result = spawnSync("python3", ["-c", script], {
    input: xml,
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test("formats article links and RFC 822 dates", () => {
  assert.equal(
    articleLink("yunesko-hbi"),
    "https://www.bers.mn/news/yunesko-hbi"
  );
  assert.equal(toRfc822("2026-12-03"), "Thu, 03 Dec 2026 12:00:00 GMT");
  assert.equal(escapeXml(`A & B < "C"`), "A &amp; B &lt; &quot;C&quot;");
});

test("builds a UTF-8 RSS 2.0 document the XML parser accepts", () => {
  const xml = buildRssDocument(
    [
      {
        slug: "yunesko-hbi",
        title: `ЮНЕСКО & "Дөрвөн монгол" <төсөл>`,
        summary: "Товч тайлбар & дэлгэрэнгүй.",
        date: "2026-12-03",
        image: "http://bers.mn/uploads/cover.jpg",
      },
      {
        slug: "second",
        title: "Хоёр дахь мэдээ",
        summary: "Хоёр дахь товч.",
        date: "2026-12-02",
        image: "https://www.bers.mn/uploads/second.png",
      },
    ],
    new Date("2026-12-04T00:00:00Z")
  );

  assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>/);
  const parsed = parseRss(xml);
  assert.equal(parsed.version, "2.0");
  assert.equal(parsed.title, "BERS.mn");
  assert.equal(parsed.items.length, 2);

  const first = parsed.items[0];
  assert.equal(first.title, `ЮНЕСКО & "Дөрвөн монгол" <төсөл>`);
  assert.equal(first.link, "https://www.bers.mn/news/yunesko-hbi");
  assert.equal(first.guid, first.link);
  assert.equal(first.description, "Товч тайлбар & дэлгэрэнгүй.");
  assert.equal(first.pubDate, "Thu, 03 Dec 2026 12:00:00 GMT");
  assert.equal(first.enclosure.url, "https://www.bers.mn/uploads/cover.jpg");
  assert.equal(first.enclosure.type, "image/jpeg");
  assert.equal(first.media.url, "https://www.bers.mn/uploads/cover.jpg");
  assert.equal(first.media.medium, "image");
  assert.equal(parsed.items[1].enclosure.type, "image/png");
});

test("keeps the latest 15 items and skips rows without a slug", () => {
  const items = Array.from({ length: 16 }, (_, index) => ({
    slug: `story-${index}`,
    title: `Мэдээ ${index}`,
    summary: "Товч",
    date: "2026-12-01",
    image: "/og-default.png",
  }));
  items.push({ title: "slug байхгүй", summary: "алгасна" });
  const parsed = parseRss(buildRssDocument(items));
  assert.equal(parsed.items.length, 15);
  assert.equal(parsed.items[0].link, "https://www.bers.mn/news/story-0");
  assert.equal(parsed.items[14].link, "https://www.bers.mn/news/story-14");
});

test("GET /rss.xml serves the news list as UTF-8 RSS", async () => {
  const originalFetch = globalThis.fetch;
  process.env.NEXT_PUBLIC_API_URL = "https://news.example";
  const article = {
    slug: "live-story",
    title: "Шинэ мэдээ",
    summary: "Өнөөдрийн товч.",
    date: "2026-12-04",
    image: "https://www.bers.mn/uploads/live.webp",
  };

  globalThis.fetch = async (url, init) => {
    assert.equal(String(url), "https://news.example/api/news?limit=15");
    assert.equal(init?.next?.revalidate, 600);
    assert.equal(init?.cache, undefined);
    return Response.json({ data: [article, ...Array(16).fill(article)] });
  };

  try {
    const { GET, revalidate } = await import("../app/rss.xml/route.js");
    assert.equal(revalidate, 600);
    const response = await GET();
    assert.equal(
      response.headers.get("content-type"),
      "application/rss+xml; charset=utf-8"
    );
    const xml = await response.text();
    const parsed = parseRss(xml);
    assert.equal(parsed.items.length, 15);
    assert.equal(parsed.items[0].link, "https://www.bers.mn/news/live-story");
    assert.equal(parsed.items[0].description, "Өнөөдрийн товч.");
    assert.equal(parsed.items[0].media.type, "image/webp");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
