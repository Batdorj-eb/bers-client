"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMe, getToken } from "@/lib/api";

let adminCheckToken = null;
let adminCheck = null;

function viewerIsAdmin() {
  const token = getToken();
  if (!token) return Promise.resolve(false);
  if (adminCheck && adminCheckToken === token) return adminCheck;
  adminCheckToken = token;
  adminCheck = getMe()
    .then((user) => user?.role === "admin")
    .catch(() => false);
  return adminCheck;
}

export default function AdminEditLink({ slug, className = "" }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;
    viewerIsAdmin().then((isAdmin) => {
      if (!cancelled && isAdmin) setVisible(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!visible || !slug) return null;

  return (
    <Link
      href={`/admin/news/${encodeURIComponent(slug)}/edit`}
      className={`inline-flex min-h-11 shrink-0 items-center justify-center border border-line bg-white px-3 text-sm font-semibold text-accent transition hover:border-accent hover:bg-accent-soft ${className}`.trim()}
    >
      Засах
    </Link>
  );
}
