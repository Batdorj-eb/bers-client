import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../app/api/advertise/route.js";

const ENV_KEYS = ["RESEND_API_KEY", "BREVO_API_KEY", "ADS_FROM_EMAIL", "ADS_TO_EMAIL"];

function validBody(overrides = {}) {
  return {
    name: "Сараа",
    organization: "Bers Test",
    email: "saraa@example.com",
    phone: "+97699112233",
    web: "https://example.com",
    startDate: "2026-12-15",
    materials: "no",
    note: "Туршилт",
    items: [
      { id: "banner-970", quantity: 20 },
      { id: "fb-story", quantity: 1 },
    ],
    ...overrides,
  };
}

async function call(body, { env = {}, fetchImpl } = {}) {
  const previous = {};
  for (const key of ENV_KEYS) {
    previous[key] = process.env[key];
    if (env[key] === undefined) delete process.env[key];
    else process.env[key] = env[key];
  }

  const originalFetch = global.fetch;
  if (fetchImpl) global.fetch = fetchImpl;

  try {
    const response = await POST(
      new Request("http://localhost/api/advertise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
    );
    const json = await response.json();
    return { status: response.status, json };
  } finally {
    global.fetch = originalFetch;
    for (const key of ENV_KEYS) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

test("Resend success emails the quote with USD to the default inbox", async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return new Response(JSON.stringify({ id: "email_1" }), { status: 200 });
  };

  const { status, json } = await call(validBody(), {
    env: {
      RESEND_API_KEY: "re_test",
      ADS_FROM_EMAIL: "ads@bers.mn",
    },
    fetchImpl,
  });

  assert.equal(status, 200);
  assert.equal(json.ok, true);
  assert.equal(json.totalMnt, 1420000);
  assert.equal(json.totalUsd, 394);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.resend.com/emails");
  const payload = JSON.parse(calls[0].options.body);
  assert.deepEqual(payload.to, ["bersmn@gmail.com"]);
  assert.equal(payload.from, "ads@bers.mn");
  assert.equal(payload.reply_to, "saraa@example.com");
  assert.match(payload.text, /970×90, 20 хоног\): 1,200,000₮ \(~\$333\)/);
  assert.match(payload.text, /220,000₮ \(~\$61\)/);
  assert.match(payload.text, /Нийт: 1,420,000₮ \(~\$394\)/);
  assert.match(payload.text, /Сараа/);
  assert.doesNotMatch(payload.text, /company_fax/);
});

test("Brevo is used when Resend is not configured", async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return new Response("{}", { status: 201 });
  };

  const { status } = await call(validBody(), {
    env: {
      BREVO_API_KEY: "brevo_test",
      ADS_FROM_EMAIL: "ads@bers.mn",
      ADS_TO_EMAIL: "owner@example.com",
    },
    fetchImpl,
  });

  assert.equal(status, 200);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.brevo.com/v3/smtp/email");
  assert.equal(calls[0].options.headers["api-key"], "brevo_test");
  const payload = JSON.parse(calls[0].options.body);
  assert.equal(payload.sender.email, "ads@bers.mn");
  assert.deepEqual(payload.to, [{ email: "owner@example.com" }]);
  assert.match(payload.textContent, /Нийт: 1,420,000₮ \(~\$394\)/);
});

test("Resend wins when both providers are configured", async () => {
  const urls = [];
  const fetchImpl = async (url) => {
    urls.push(url);
    return new Response("{}", { status: 200 });
  };

  const { status } = await call(validBody(), {
    env: {
      RESEND_API_KEY: "re_test",
      BREVO_API_KEY: "brevo_test",
      ADS_FROM_EMAIL: "ads@bers.mn",
    },
    fetchImpl,
  });

  assert.equal(status, 200);
  assert.deepEqual(urls, ["https://api.resend.com/emails"]);
});

test("missing email env returns 503 and does not call a provider", async () => {
  let called = false;
  const fetchImpl = async () => {
    called = true;
    return new Response("{}", { status: 200 });
  };

  const { status, json } = await call(validBody(), { env: {}, fetchImpl });
  assert.equal(status, 503);
  assert.equal(json.error, "email_not_configured");
  assert.equal(called, false);
});

test("a provider key without a from address returns 503", async () => {
  const { status } = await call(validBody(), {
    env: { RESEND_API_KEY: "re_test" },
    fetchImpl: async () => new Response("{}", { status: 200 }),
  });
  assert.equal(status, 503);
});

test("validation rejects a bad email, a missing name, and a zero quantity", async () => {
  const env = { RESEND_API_KEY: "re_test", ADS_FROM_EMAIL: "ads@bers.mn" };
  const fetchImpl = async () => {
    throw new Error("should not send");
  };

  const badEmail = await call(validBody({ email: "not-an-email" }), { env, fetchImpl });
  assert.equal(badEmail.status, 400);

  const missingName = await call(validBody({ name: "  " }), { env, fetchImpl });
  assert.equal(missingName.status, 400);
  assert.match(missingName.json.error, /Нэр/);

  const zero = await call(
    validBody({ items: [{ id: "banner-728", quantity: 0 }] }),
    { env, fetchImpl }
  );
  assert.equal(zero.status, 400);

  const offStep = await call(
    validBody({ items: [{ id: "banner-970", quantity: 2 }] }),
    { env, fetchImpl }
  );
  assert.equal(offStep.status, 400);

  const emptyItems = await call(validBody({ items: [] }), { env, fetchImpl });
  assert.equal(emptyItems.status, 400);

  const badDate = await call(validBody({ startDate: "2026-13-40" }), { env, fetchImpl });
  assert.equal(badDate.status, 400);
});

test("honeypot returns success without sending", async () => {
  let called = false;
  const { status, json } = await call(validBody({ company_fax: "https://spam.test" }), {
    env: {},
    fetchImpl: async () => {
      called = true;
      return new Response("{}", { status: 200 });
    },
  });

  assert.equal(status, 200);
  assert.equal(json.ok, true);
  assert.equal(called, false);
});
