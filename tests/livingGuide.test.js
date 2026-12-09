import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isGuideCategory, selectGuideArticles } from "../lib/livingGuide.js";

function article(slug, title, extra = {}) {
  return { slug, title, summary: "", content: "", categorySlug: "law-policy", ...extra };
}

describe("living guide", () => {
  it("matches practical phrases in the body and broad words only in the lead", () => {
    const picked = selectGuideArticles([
      article("wage", "16 мужид доод цалин нэмэгдэнэ"),
      article("license", "Жолооч нарт", {
        content: "Жолооны үнэмлэх авах журам энд тайлбарлагдана.",
      }),
      article("visa-title", "Монгол зэрэг орны визний хүсэлт шийдэгджээ"),
      article("visa-body", "Энгийн гарчиг", {
        content: "Текст дотор виз гэсэн үг нэг удаа орно.",
      }),
      article("camp", "Амралтын өдөр", { content: "Camping rules are posted at the gate." }),
      article("fine", "Торгууль төлөх хугацаа"),
      article("plain", "Боксчин тулаан хийнэ"),
      article("rent-body", "Тусламжийн хөтөлбөр", {
        content: "Зардлын дунд түрээс багтаж болно.",
      }),
    ]);
    const ids = picked.map((item) => item.article.slug);
    assert.deepEqual(ids, ["wage", "license", "visa-title", "camp", "fine"]);
    assert.equal(picked.find((item) => item.article.slug === "wage").topic.id, "wage");
    assert.equal(picked.find((item) => item.article.slug === "camp").topic.id, "camping");
  });

  it("keeps a wage story out of the broader law bucket", () => {
    const [only] = selectGuideArticles([
      article("both", "Доод цалин ба хуулийн өөрчлөлт"),
    ]);
    assert.equal(only.topic.id, "wage");
  });

  it("includes a guide category even without a keyword", () => {
    assert.equal(isGuideCategory({ categorySlug: "guide", category: "Заавар" }), true);
    const [item] = selectGuideArticles([
      article("evergreen", "Өдөр тутмын тэмдэглэл", { categorySlug: "guide", category: "Заавар" }),
    ]);
    assert.equal(item.article.slug, "evergreen");
    assert.equal(item.topic, null);
  });

  it("can filter to one topic", () => {
    const picked = selectGuideArticles(
      [
        article("wage", "Доод цалин нэмэгдэнэ"),
        article("visa", "Визний хүсэлт"),
      ],
      { topicId: "visa" }
    );
    assert.deepEqual(
      picked.map((item) => item.article.slug),
      ["visa"]
    );
  });
});
