import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test } from "node:test";
import { POST } from "../app/api/newsletter/route.js";
import { BREVO_DOI_URL } from "./newsletter.js";
import { NEWSLETTER_COPY } from "./newsletterCopy.js";

const ENV_KEYS = [
  "BREVO_API_KEY",
  "BREVO_LIST_ID",
  "BREVO_DOI_TEMPLATE_ID",
  "BREVO_REDIRECT_URL",
];

const READY_ENV = {
  BREVO_API_KEY: "xkeysib-test-secret",
  BREVO_LIST_ID: "36",
  BREVO_DOI_TEMPLATE_ID: "2",
  BREVO_REDIRECT_URL: "https://www.bers.mn/newsletter/confirmed",
};

function applyEnv(values) {
  for (const key of ENV_KEYS) delete process.env[key];
  for (const [key, value] of Object.entries(values)) {
    process.env[key] = value;
  }
}

function postJson(body) {
  return POST(
    new Request("http://localhost/api/newsletter", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}

describe("POST /api/newsletter", { concurrency: false }, () => {
  let originalFetch;

  beforeEach(() => {
    originalFetch = globalThis.fetch;
    applyEnv({});
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    applyEnv({});
  });

  test("missing env returns 503 and does not call Brevo", async () => {
    let called = false;
    globalThis.fetch = async () => {
      called = true;
      throw new Error("Brevo should not be called");
    };

    const response = await postJson({ email: "reader@example.com" });
    const body = await response.json();

    assert.equal(response.status, 503);
    assert.equal(body.ok, false);
    assert.match(body.error, /түр ажиллахгүй байна/);
    assert.equal(called, false);
    assert.equal(JSON.stringify(body).includes("xkeysib"), false);
  });

  test("invalid email returns 400 and does not call Brevo", async () => {
    applyEnv(READY_ENV);
    let called = false;
    globalThis.fetch = async () => {
      called = true;
      throw new Error("Brevo should not be called");
    };

    const response = await postJson({ email: "not-an-email" });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error, NEWSLETTER_COPY.invalidEmail);
    assert.equal(called, false);
  });

  test("success posts double opt-in to Brevo without exposing the key", async () => {
    applyEnv(READY_ENV);
    let captured;
    globalThis.fetch = async (url, init) => {
      captured = { url: String(url), init };
      return new Response("{}", { status: 201 });
    };

    const response = await postJson({
      email: "  Reader@Example.com  ",
      website: "",
    });
    const body = await response.json();
    const sent = JSON.parse(captured.init.body);

    assert.equal(response.status, 200);
    assert.deepEqual(body, { ok: true });
    assert.equal(captured.url, BREVO_DOI_URL);
    assert.equal(captured.init.method, "POST");
    assert.equal(captured.init.headers["api-key"], READY_ENV.BREVO_API_KEY);
    assert.equal(sent.email, "Reader@Example.com");
    assert.deepEqual(sent.includeListIds, [36]);
    assert.equal(sent.templateId, 2);
    assert.equal(sent.redirectionUrl, READY_ENV.BREVO_REDIRECT_URL);
    assert.equal(JSON.stringify(body).includes(READY_ENV.BREVO_API_KEY), false);
  });

  test("a filled honeypot is accepted and not forwarded", async () => {
    applyEnv(READY_ENV);
    let called = false;
    globalThis.fetch = async () => {
      called = true;
      return new Response("{}", { status: 201 });
    };

    const response = await postJson({
      email: "reader@example.com",
      website: "https://spam.example",
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
    assert.equal(called, false);
  });

  test("a Brevo failure stays calm and hides the upstream body", async () => {
    applyEnv(READY_ENV);
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: READY_ENV.BREVO_API_KEY }), {
        status: 400,
      });

    const response = await postJson({ email: "reader@example.com" });
    const body = await response.json();
    assert.equal(response.status, 502);
    assert.equal(body.error, NEWSLETTER_COPY.failed);
    assert.equal(JSON.stringify(body).includes(READY_ENV.BREVO_API_KEY), false);
  });
});
