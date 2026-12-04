import {
  ADS_INBOX,
  buildQuote,
  renderAdvertiseEmail,
} from "./adPricing.js";

function clean(value, max) {
  return String(value ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .trim()
    .slice(0, max);
}

function isIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function validateAdvertiseRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Хүсэлт буруу байна." };
  }

  const name = clean(body.name, 80);
  if (!name) return { ok: false, error: "Нэрээ оруулна уу." };

  const organization = clean(body.organization, 120);
  if (!organization) return { ok: false, error: "Байгууллагаа оруулна уу." };

  const email = clean(body.email, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Имэйл хаягаа шалгана уу." };
  }

  const phone = clean(body.phone, 40);
  if (phone.length < 6) return { ok: false, error: "Утасны дугаараа оруулна уу." };

  if (typeof body.web === "string" && body.web.trim().length > 200) {
    return { ok: false, error: "Вэб хаяг хэт урт байна." };
  }
  const web = clean(body.web, 200);

  const startDate = clean(body.startDate, 10);
  if (!isIsoDate(startDate)) {
    return { ok: false, error: "Эхлэх огноог оруулна уу." };
  }

  if (body.materials !== "yes" && body.materials !== "no") {
    return { ok: false, error: "Бэлэн материал байгаа эсэхийг сонгоно уу." };
  }

  if (typeof body.note === "string" && body.note.trim().length > 2000) {
    return { ok: false, error: "Тэмдэглэл хэт урт байна." };
  }
  const note = clean(body.note, 2000);

  const quote = buildQuote(body.items);
  if (!quote.ok) return quote;

  return {
    ok: true,
    contact: {
      name,
      organization,
      email,
      phone,
      web,
      startDate,
      materials: body.materials,
      note,
    },
    quote,
  };
}

async function deliverEmail({ from, to, replyTo, subject, text, env, fetchImpl }) {
  const resendKey = String(env.RESEND_API_KEY || "").trim();
  const brevoKey = String(env.BREVO_API_KEY || "").trim();

  if (resendKey && from) {
    const res = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: replyTo,
        subject,
        text,
      }),
    });
    return res.ok;
  }

  if (brevoKey && from) {
    const res = await fetchImpl("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": brevoKey,
        accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sender: { email: from, name: "Bers.mn" },
        to: [{ email: to }],
        replyTo: { email: replyTo, name: "Bers.mn" },
        subject,
        textContent: text,
      }),
    });
    return res.ok;
  }

  return null;
}

export async function handleAdvertisePost(request, deps = {}) {
  const env = deps.env || process.env;
  const fetchImpl = deps.fetchImpl || fetch;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Хүсэлт буруу байна." }, { status: 400 });
  }

  if (String(body?.company_fax || "").trim()) {
    return Response.json({ ok: true });
  }

  const validated = validateAdvertiseRequest(body);
  if (!validated.ok) {
    return Response.json({ error: validated.error }, { status: 400 });
  }

  const from = String(env.ADS_FROM_EMAIL || "").trim();
  const to = String(env.ADS_TO_EMAIL || "").trim() || ADS_INBOX;
  const text = renderAdvertiseEmail(validated.contact, validated.quote);
  const subject = `Зар сурталчилгааны хүсэлт — ${validated.contact.name}`;

  try {
    const sent = await deliverEmail({
      from,
      to,
      replyTo: validated.contact.email,
      subject,
      text,
      env,
      fetchImpl,
    });

    if (sent === null) {
      return Response.json({ error: "email_not_configured" }, { status: 503 });
    }
    if (!sent) {
      return Response.json({ error: "send_failed" }, { status: 502 });
    }
  } catch {
    return Response.json({ error: "send_failed" }, { status: 502 });
  }

  return Response.json({
    ok: true,
    totalMnt: validated.quote.totalMnt,
    totalUsd: validated.quote.totalUsd,
    lines: validated.quote.lines,
  });
}
