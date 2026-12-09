import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  articleMatchesState,
  articlesForState,
  findState,
  statesWithArticles,
  US_STATES,
} from "../lib/usPlaces.js";

function article(title, extra = {}) {
  return { slug: "story", title, summary: "", content: "", ...extra };
}

describe("US place matching", () => {
  it("lists every state and the district once", () => {
    assert.equal(US_STATES.length, 51);
    assert.ok(findState("colorado"));
    assert.equal(findState("dc")?.slug, "district-of-columbia");
    assert.equal(findState("nope"), null);
  });

  it("matches English and inflected Mongolian names to the state", () => {
    assert.equal(articleMatchesState(article("Денверийн сургуулиуд"), "colorado"), true);
    assert.equal(
      articleMatchesState(article("Гангаас хохирсон Колорадогийн бизнес"), "colorado"),
      true
    );
    assert.equal(articleMatchesState(article("myColorado апп"), "colorado"), true);
    assert.equal(articleMatchesState(article("Chicago-д төв нээгдлээ"), "illinois"), true);
    assert.equal(articleMatchesState(article("Иллинойсыг шүүхэд өглөө"), "illinois"), true);
    assert.equal(articleMatchesState(article("Сиэтлд тоглолт хийнэ"), "washington"), true);
    assert.equal(articleMatchesState(article("New York City"), "new-york"), true);
    assert.equal(articleMatchesState(article("Los Angeles хот"), "california"), true);
  });

  it("does not treat Kansas City as the state of Kansas", () => {
    const story = article("Kansas City-д паспортын агентлаг нээгдэнэ");
    assert.equal(articleMatchesState(story, "missouri"), true);
    assert.equal(articleMatchesState(story, "kansas"), false);
    assert.equal(articleMatchesState(article("Kansas мужид"), "kansas"), true);
  });

  it("keeps Washington, D.C. off the state of Washington", () => {
    const dc = article("Washington, D.C. хотод уулзалт болно");
    assert.equal(articleMatchesState(dc, "district-of-columbia"), true);
    assert.equal(articleMatchesState(dc, "washington"), false);
    assert.equal(articleMatchesState(article("Washington мужид хамгаалалт өргөжнө"), "washington"), true);
    assert.equal(
      articleMatchesState(article("Washington мужид хамгаалалт өргөжнө"), "district-of-columbia"),
      false
    );
  });

  it("does not count West Virginia as Virginia", () => {
    const story = article("West Virginia");
    assert.equal(articleMatchesState(story, "west-virginia"), true);
    assert.equal(articleMatchesState(story, "virginia"), false);
  });

  it("reads tags and ignores a lookalike word", () => {
    assert.equal(
      articleMatchesState(article("Мэдээ", { tags: ["Denver", "community"] }), "colorado"),
      true
    );
    assert.equal(articleMatchesState(article("Coloradan"), "colorado"), false);
    assert.equal(articleMatchesState(article("эрүүл мэндийн даатгал"), "maine"), false);
    assert.equal(articleMatchesState(article("New Yorker"), "new-york"), false);
  });

  it("collects only states that have articles, busiest first", () => {
    const places = statesWithArticles([
      article("Denver", { slug: "a" }),
      article("Chicago", { slug: "b" }),
      article("Денвер", { slug: "c" }),
    ]);
    assert.deepEqual(
      places.map((place) => place.slug),
      ["colorado", "illinois"]
    );
    assert.equal(places[0].count, 2);
    assert.equal(articlesForState([{ slug: "a", title: "Boston" }], "massachusetts").length, 1);
  });
});
