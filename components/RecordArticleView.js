"use client";

import { useEffect } from "react";
import { recordNewsView } from "@/lib/api";
import {
  VIEW_VISITOR_KEY,
  isVisitorId,
  shouldCountView,
  viewDay,
  viewStorageKey,
} from "@/lib/articleMeta";

const started = new Set();

function visitorId() {
  try {
    const existing = localStorage.getItem(VIEW_VISITOR_KEY);
    if (isVisitorId(existing)) return existing;
    const next = crypto.randomUUID();
    localStorage.setItem(VIEW_VISITOR_KEY, next);
    return isVisitorId(next) ? next : null;
  } catch {
    return null;
  }
}

export default function RecordArticleView({ slug }) {
  useEffect(() => {
    if (!slug || typeof navigator === "undefined") return undefined;
    if (
      !shouldCountView({
        userAgent: navigator.userAgent,
        webdriver: Boolean(navigator.webdriver),
      })
    ) {
      return undefined;
    }

    const key = viewStorageKey(slug, viewDay());
    if (started.has(key)) return undefined;

    let seen = null;
    try {
      seen = localStorage.getItem(key);
    } catch {
      return undefined;
    }
    if (seen) return undefined;

    const id = visitorId();
    if (!id) return undefined;

    started.add(key);
    recordNewsView(slug, id).then((data) => {
      if (!data) {
        started.delete(key);
        return;
      }
      try {
        localStorage.setItem(key, "1");
      } catch {
        // The server already stored this visitor for today.
      }
    });

    return undefined;
  }, [slug]);

  return null;
}
