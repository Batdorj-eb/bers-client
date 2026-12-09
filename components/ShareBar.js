"use client";

import { useState } from "react";
import FacebookIcon from "@/components/FacebookIcon";
import { facebookShareUrl, messengerShareUrl } from "@/lib/shareLinks";

const buttonClass =
  "inline-flex min-h-11 items-center gap-2 border border-line bg-surface px-3 text-sm font-semibold text-ink-soft transition hover:border-accent hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function isMobileDevice() {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

async function writeClipboard(url) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return;
    }
  } catch {
    // Some browsers expose clipboard but reject the write. Fall through.
  }
  const input = document.createElement("textarea");
  input.value = url;
  input.setAttribute("readonly", "");
  input.style.position = "fixed";
  input.style.left = "-9999px";
  document.body.appendChild(input);
  input.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(input);
  if (!ok) throw new Error("copy failed");
}

export default function ShareBar({ url }) {
  const [copied, setCopied] = useState(false);
  const appId = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID || "";
  const facebook = facebookShareUrl(url);
  const messenger = messengerShareUrl(url, { appId });

  const copyLink = async () => {
    try {
      await writeClipboard(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const onMessengerClick = (event) => {
    if (!isMobileDevice()) return;
    event.preventDefault();
    window.location.href = messengerShareUrl(url, { mobile: true });
  };

  return (
    <div className="mt-5 flex flex-wrap items-center gap-2" aria-label="Хуваалцах">
      <a
        href={facebook}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass}
      >
        <FacebookIcon className="h-3.5 w-3.5" />
        Facebook
      </a>
      <a
        href={messenger}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass}
        onClick={onMessengerClick}
      >
        Messenger
      </a>
      <button type="button" onClick={copyLink} className={buttonClass}>
        Холбоос хуулах
      </button>
      <span role="status" aria-live="polite" className="min-h-5 text-sm text-muted">
        {copied ? "Хуулагдлаа" : ""}
      </span>
    </div>
  );
}
