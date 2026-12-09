import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { articlePageUrl, facebookShareUrl, messengerShareUrl } from "../lib/shareLinks.js";

describe("share links", () => {
  const page = "https://www.bers.mn/news/sample-story";

  it("builds a public article url", () => {
    assert.equal(articlePageUrl("sample-story"), page);
  });

  it("shares to Facebook without tracking parameters", () => {
    const url = facebookShareUrl(page);
    assert.equal(url, `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(page)}`);
    assert.equal(url.includes("fbclid"), false);
  });

  it("opens Messenger on the phone and the Facebook dialog on desktop", () => {
    assert.equal(
      messengerShareUrl(page, { mobile: true }),
      `fb-messenger://share/?link=${encodeURIComponent(page)}`
    );
    const dialog = new URL(messengerShareUrl(page));
    assert.equal(dialog.origin + dialog.pathname, "https://www.facebook.com/dialog/send");
    assert.equal(dialog.searchParams.get("link"), page);
    assert.equal(dialog.searchParams.get("redirect_uri"), page);
    assert.equal(dialog.searchParams.get("display"), "popup");
    assert.equal(dialog.searchParams.get("app_id"), null);
    assert.equal(dialog.search.includes("fbclid"), false);

    const withApp = new URL(messengerShareUrl(page, { appId: "123" }));
    assert.equal(withApp.searchParams.get("app_id"), "123");
  });
});
