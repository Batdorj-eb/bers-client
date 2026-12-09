import { subscribeNewsletter } from "../../../lib/newsletter.js";

export async function POST(request) {
  let payload = {};
  try {
    const body = await request.json();
    if (body && typeof body === "object" && !Array.isArray(body)) {
      payload = body;
    }
  } catch {
    payload = {};
  }

  const result = await subscribeNewsletter({
    email: payload.email,
    website: payload.website,
    env: process.env,
  });

  return Response.json(result.body, {
    status: result.status,
    headers: { "Cache-Control": "no-store" },
  });
}
