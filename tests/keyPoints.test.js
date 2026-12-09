import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { extractKeyPoints, splitSentences } from "../lib/keyPoints.js";

describe("extractKeyPoints", () => {
  it("uses keyPoints, one line per point, and caps at three", () => {
    const points = extractKeyPoints({
      keyPoints: "Эхний санаа\nХоёр дахь санаа\nГурав\nДөрөв дэх нь хасагдана",
      summary: "Энэ бол товч агуулга.",
      content: "Өөр өгүүлбэр энд байна. Дараагийнх нь хэрэггүй.",
    });
    assert.deepEqual(points, ["Эхний санаа", "Хоёр дахь санаа", "Гурав"]);
  });

  it("accepts an array and the key_points alias", () => {
    assert.deepEqual(
      extractKeyPoints({ key_points: ["Нэгдүгээр мөр", "Хоёрдугаар мөр"] }),
      ["Нэгдүгээр мөр", "Хоёрдугаар мөр"]
    );
  });

  it("uses excerpt when it is not the same text as the lead", () => {
    const points = extractKeyPoints({
      summary: "Товч өгүүлбэр энд байна, уншигчид харагдана.",
      excerpt: "Эхний онцлох санаа энд бичигдэнэ.\nХоёр дахь онцлох санаа.",
    });
    assert.equal(points.length, 2);
    assert.match(points[0], /Эхний онцлох/);
  });

  it("does not repeat a single-paragraph summary when the body can supply lines", () => {
    const summary =
      "New York хот үнэгүй утсаа долоо хоногийн турш ажиллуулж эхэлжээ.";
    const points = extractKeyPoints({
      summary,
      content: [
        summary,
        "Утас даваагаас баасан гараг хүртэл 9-20 цагт ажиллана.",
        "Зөвлөхүүд хэд хэдэн хэлээр ярьдаг бөгөөд орчуулга авах боломжтой.",
        "Магадлал",
        "Энэ хэсгийн өгүүлбэр гол санаанд орохгүй.",
      ].join("\n"),
    });
    assert.equal(points.length, 2);
    assert.match(points[0], /9-20/);
    assert.equal(points.some((point) => point.includes("Магадлал")), false);
    assert.equal(points.some((point) => point.includes(summary.slice(0, 24))), false);
  });

  it("reads a summary that was written as one point per line", () => {
    const points = extractKeyPoints({
      summary: "Эхний гол санаа энд байна\nХоёр дахь гол санаа энд байна",
      content: "",
    });
    assert.equal(points.length, 2);
  });

  it("hides the box when nothing usable remains", () => {
    assert.deepEqual(extractKeyPoints({ summary: "", content: "" }), []);
    assert.deepEqual(extractKeyPoints(null), []);
    assert.deepEqual(
      extractKeyPoints({ summary: "Богино.", content: "Бас богино." }),
      []
    );
  });

  it("keeps decimals inside a sentence", () => {
    const sentences = splitSentences("Төсвөөс 1.5 сая доллар гарна. Дараагийн өгүүлбэр эхэлнэ.");
    assert.equal(sentences.length, 2);
    assert.match(sentences[0], /1\.5 сая/);
  });
});
