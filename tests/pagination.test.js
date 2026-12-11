import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CATEGORY_PAGE_SIZE,
  articlesForPage,
  categoryPageHref,
  categoryPageRedirect,
  paginationItems,
  resolveCategoryPage,
} from "../lib/pagination.js";

function articles(count) {
  return Array.from({ length: count }, (_, index) => ({ slug: `story-${index}` }));
}

describe("category page size", () => {
  it("shows 20 articles per page", () => {
    assert.equal(CATEGORY_PAGE_SIZE, 20);
    const page = articlesForPage(articles(45), 2);
    assert.equal(page.length, 20);
    assert.equal(page[0].slug, "story-20");
    assert.equal(page[19].slug, "story-39");
    assert.equal(articlesForPage(articles(45), 3).length, 5);
  });

  it("keeps a full last page of 20", () => {
    const page = articlesForPage(articles(40), 2);
    assert.equal(page.length, 20);
    assert.equal(page[0].slug, "story-20");
  });

  it("puts the 21st article alone on page 2", () => {
    assert.equal(articlesForPage(articles(21), 1).length, 20);
    assert.deepEqual(
      articlesForPage(articles(21), 2).map((item) => item.slug),
      ["story-20"]
    );
  });
});

describe("resolveCategoryPage", () => {
  it("defaults a missing query to page 1", () => {
    const resolved = resolveCategoryPage(undefined, 38);
    assert.equal(resolved.page, 1);
    assert.equal(resolved.pages, 2);
    assert.equal(resolved.status, "default");
    assert.equal(categoryPageRedirect("law-policy", undefined, 38), null);
  });

  it("accepts a page inside the range", () => {
    const resolved = resolveCategoryPage("2", 38);
    assert.equal(resolved.page, 2);
    assert.equal(resolved.pages, 2);
    assert.equal(categoryPageRedirect("law-policy", "2", 38), null);
    assert.equal(categoryPageRedirect("law-policy", " 2 ", 38), null);
  });

  it("sends an explicit first page to the bare category URL", () => {
    assert.equal(resolveCategoryPage("1", 38).page, 1);
    assert.equal(
      categoryPageRedirect("law-policy", "1", 38),
      "/category/law-policy"
    );
  });

  it("clamps a page past the end to the last page", () => {
    assert.deepEqual(resolveCategoryPage("9", 45), {
      page: 3,
      pages: 3,
      status: "out-of-range",
    });
    assert.equal(
      categoryPageRedirect("entrepreneurship", "9", 45),
      "/category/entrepreneurship?page=3"
    );
  });

  it("falls back to page 1 for invalid values", () => {
    for (const value of ["0", "-1", "abc", "1.5", "2abc", "", "  ", ["2", "3"]]) {
      const resolved = resolveCategoryPage(value, 38);
      assert.equal(resolved.page, 1, String(value));
      assert.equal(resolved.status, "invalid", String(value));
      assert.equal(
        categoryPageRedirect("health", value, 38),
        "/category/health"
      );
    }
  });

  it("drops an out-of-range page when the category fits on one page", () => {
    assert.equal(resolveCategoryPage("4", 20).pages, 1);
    assert.equal(resolveCategoryPage("4", 20).page, 1);
    assert.equal(resolveCategoryPage(undefined, 14).pages, 1);
    assert.equal(categoryPageRedirect("homeland-world", "4", 14), "/category/homeland-world");
    assert.equal(categoryPageRedirect("homeland-world", undefined, 14), null);
  });

  it("builds shareable page links", () => {
    assert.equal(categoryPageHref("education", 1), "/category/education");
    assert.equal(categoryPageHref("education", 2), "/category/education?page=2");
  });
});

describe("paginationItems", () => {
  it("lists every page when the row still fits", () => {
    assert.deepEqual(paginationItems(1, 1), [1]);
    assert.deepEqual(paginationItems(2, 2, 1), [1, 2]);
    assert.deepEqual(paginationItems(1, 5, 0), [1, 2, 3, 4, 5]);
    assert.deepEqual(paginationItems(4, 7, 1), [1, 2, 3, 4, 5, 6, 7]);
    assert.deepEqual(paginationItems(1, 6, 0), [1, "ellipsis", 6]);
  });

  it("inserts an ellipsis and keeps the current page's neighbors", () => {
    assert.deepEqual(paginationItems(1, 10, 1), [1, 2, "ellipsis", 10]);
    assert.deepEqual(paginationItems(2, 10, 1), [1, 2, 3, "ellipsis", 10]);
    assert.deepEqual(paginationItems(5, 10, 1), [
      1,
      "ellipsis",
      4,
      5,
      6,
      "ellipsis",
      10,
    ]);
    assert.deepEqual(paginationItems(10, 10, 1), [1, "ellipsis", 9, 10]);
  });

  it("uses a shorter window when no neighbors are requested", () => {
    assert.deepEqual(paginationItems(1, 10, 0), [1, "ellipsis", 10]);
    assert.deepEqual(paginationItems(5, 10, 0), [1, "ellipsis", 5, "ellipsis", 10]);
    assert.deepEqual(paginationItems(10, 10, 0), [1, "ellipsis", 10]);
  });

  it("fills a one-page gap instead of showing an ellipsis", () => {
    assert.deepEqual(paginationItems(4, 10, 1), [1, 2, 3, 4, 5, "ellipsis", 10]);
    assert.deepEqual(paginationItems(3, 8, 0), [1, 2, 3, "ellipsis", 8]);
  });
});
