import { NEWSLETTER_COPY, isValidEmail } from "./newsletterCopy.js";

export const BREVO_DOI_URL =
  "https://api.brevo.com/v3/contacts/doubleOptinConfirmation";

const BREVO_TIMEOUT_MS = 8000;

function configuredBrevo(env) {
  const apiKey = String(env?.BREVO_API_KEY || "").trim();
  const listRaw = String(env?.BREVO_LIST_ID || "").trim();
  const templateRaw = String(env?.BREVO_DOI_TEMPLATE_ID || "").trim();
  const redirectUrl = String(env?.BREVO_REDIRECT_URL || "").trim();
  const listId = Number(listRaw);
  const templateId = Number(templateRaw);

  let redirectOk = false;
  try {
    const url = new URL(redirectUrl);
    redirectOk = url.protocol === "https:" || url.protocol === "http:";
  } catch {
    redirectOk = false;
  }

  if (
    !apiKey ||
    !Number.isInteger(listId) ||
    listId <= 0 ||
    !Number.isInteger(templateId) ||
    templateId <= 0 ||
    !redirectOk
  ) {
    return null;
  }

  return { apiKey, listId, templateId, redirectUrl };
}

export async function subscribeNewsletter({
  email,
  website,
  env,
  fetchImpl,
} = {}) {
  if (String(website ?? "").trim()) {
    return { status: 200, body: { ok: true } };
  }

  const trimmed = String(email ?? "").trim();
  if (!isValidEmail(trimmed)) {
    return {
      status: 400,
      body: { ok: false, error: NEWSLETTER_COPY.invalidEmail },
    };
  }

  const config = configuredBrevo(env);
  if (!config) {
    return {
      status: 503,
      body: { ok: false, error: NEWSLETTER_COPY.unavailable },
    };
  }

  const doFetch = fetchImpl || globalThis.fetch;
  let response;
  try {
    response = await doFetch(BREVO_DOI_URL, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": config.apiKey,
      },
      body: JSON.stringify({
        email: trimmed,
        includeListIds: [config.listId],
        templateId: config.templateId,
        redirectionUrl: config.redirectUrl,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(BREVO_TIMEOUT_MS),
    });
  } catch {
    return {
      status: 503,
      body: { ok: false, error: NEWSLETTER_COPY.unavailable },
    };
  }

  if (response.ok) {
    return { status: 200, body: { ok: true } };
  }

  return {
    status: 502,
    body: { ok: false, error: NEWSLETTER_COPY.failed },
  };
}
