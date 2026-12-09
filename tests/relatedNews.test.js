import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { selectRelatedArticles } from "../lib/relatedNews.js";

function item(slug, categorySlug) {
  return { slug, categorySlug, category: categorySlug, title: slug };
}

describe("selectRelatedArticles", () => {
  const current = item("current", "law-policy");

  it("prefers the same category, then fills from the rest, and drops the current article", () => {
    const picked = selectRelatedArticles(
      [
        item("other-1", "health"),
        item("same-1", "law-policy"),
        current,
        item("same-2", "law-policy"),
        item("other-2", "community"),
        item("same-1", "law-policy"),
      ],
      current,
      { limit: 4 }
    );
    assert.deepEqual(
      picked.map((article) => article.slug),
      ["same-1", "same-2", "other-1", "other-2"]
    );
  });

  it("skips drafts and returns nothing for an empty pool", () => {
    const picked = selectRelatedArticles(
      [{ ...item("draft", "law-policy"), status: "draft" }, current],
      current
    );
    assert.deepEqual(picked, []);
    assert.deepEqual(selectRelatedArticles(null, current), []);
  });
});
