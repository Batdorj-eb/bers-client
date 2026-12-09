"use client";

import { useId, useState } from "react";
import { NEWSLETTER_COPY, isValidEmail } from "@/lib/newsletterCopy";

export default function NewsletterSignup({ variant = "paper", className = "" }) {
  const reactId = useId();
  const emailId = `${reactId}-email`;
  const errorId = `${reactId}-error`;
  const privacyId = `${reactId}-privacy`;
  const honeypotId = `${reactId}-website`;
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("idle");

  const ink = variant === "ink";
  const pending = status === "submitting";

  async function onSubmit(event) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!isValidEmail(trimmed)) {
      setError(NEWSLETTER_COPY.invalidEmail);
      setStatus("error");
      return;
    }

    setError("");
    setStatus("submitting");

    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, website }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(
          typeof data?.error === "string" && data.error
            ? data.error
            : NEWSLETTER_COPY.unavailable
        );
        setStatus("error");
        return;
      }
      setStatus("success");
    } catch {
      setError(NEWSLETTER_COPY.unavailable);
      setStatus("error");
    }
  }

  const describedBy = error ? `${privacyId} ${errorId}` : privacyId;

  return (
    <section
      aria-label="Өглөөний мэдээ"
      className={[
        "relative min-w-0 max-w-full",
        ink ? "" : "border border-line bg-surface/80 p-4 sm:p-5",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <p
        className={
          ink
            ? "text-sm leading-relaxed text-white/75"
            : "text-sm leading-relaxed text-ink-soft sm:text-[15px]"
        }
      >
        {NEWSLETTER_COPY.body}
      </p>

      {status === "success" ? (
        <p
          role="status"
          className={
            ink
              ? "mt-4 border-l-4 border-accent pl-4 text-sm leading-relaxed text-white"
              : "mt-4 border-l-4 border-accent pl-4 text-sm leading-relaxed text-ink"
          }
        >
          {NEWSLETTER_COPY.success}
        </p>
      ) : (
        <form className="mt-4 min-w-0" noValidate onSubmit={onSubmit}>
          <div className="sr-only" aria-hidden="true">
            <label htmlFor={honeypotId}>Вэб сайт</label>
            <input
              id={honeypotId}
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
            />
          </div>

          <label htmlFor={emailId} className="sr-only">
            {NEWSLETTER_COPY.placeholder}
          </label>
          <div
            className={
              ink
                ? "flex min-w-0 flex-col gap-3"
                : "flex min-w-0 flex-col gap-3 sm:flex-row sm:items-stretch"
            }
          >
            <input
              id={emailId}
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={254}
              required
              placeholder={NEWSLETTER_COPY.placeholder}
              value={email}
              aria-invalid={error ? "true" : "false"}
              aria-describedby={describedBy}
              onChange={(event) => {
                setEmail(event.target.value);
                if (error) setError("");
              }}
              className="box-border min-h-11 w-full min-w-0 max-w-full flex-1 border border-line bg-white px-3 text-base text-ink outline-none placeholder:text-muted focus:border-accent"
            />
            <button
              type="submit"
              disabled={pending}
              className={[
                "box-border inline-flex min-h-11 shrink-0 items-center justify-center bg-accent px-5 text-sm font-semibold text-white transition hover:bg-accent-deep disabled:opacity-60",
                ink ? "w-full" : "w-full sm:w-auto",
              ].join(" ")}
            >
              {pending ? NEWSLETTER_COPY.pending : NEWSLETTER_COPY.button}
            </button>
          </div>

          {error ? (
            <p
              id={errorId}
              role="alert"
              className={
                ink
                  ? "mt-3 text-sm leading-relaxed text-[#ffd6dc]"
                  : "mt-3 text-sm leading-relaxed text-accent-deep"
              }
            >
              {error}
            </p>
          ) : null}
        </form>
      )}

      <p
        id={privacyId}
        className={
          ink
            ? "mt-3 text-xs leading-relaxed text-white/50"
            : "mt-3 text-xs leading-relaxed text-muted"
        }
      >
        {NEWSLETTER_COPY.privacy}
      </p>
    </section>
  );
}
