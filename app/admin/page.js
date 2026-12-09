"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { deleteNews, getNewsList, serverDraftsSupported } from "@/lib/api";
import { formatAdminViewCount } from "@/lib/articleMeta";
import { isDraftArticle } from "@/lib/newsVisibility";
import { FeaturedListBadge, FeaturedUnpinButton } from "@/components/admin/FeaturedPin";
import ScheduleBadge from "@/components/admin/ScheduleBadge";
import { pickFeaturedArticle } from "@/lib/featured";
import { isScheduled } from "@/lib/schedule";

export default function AdminNewsListPage() {
  const [published, setPublished] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [draftsSupported, setDraftsSupported] = useState(true);
  const [tab, setTab] = useState("published");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [publishedList, draftList, supported] = await Promise.all([
          getNewsList({ includeScheduled: true }),
          getNewsList({ status: "draft" }),
          serverDraftsSupported(),
        ]);
        if (cancelled) return;
        setPublished(publishedList || []);
        setDrafts(draftList || []);
        setDraftsSupported(Boolean(supported));
      } catch (err) {
        if (!cancelled) setError(err.message || "Мэдээ ачаалж чадсангүй");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const onDelete = (slug) => {
    if (!confirm("Энэ мэдээг устгах уу?")) return;
    startTransition(async () => {
      try {
        await deleteNews(slug);
        setPublished((prev) => prev.filter((item) => item.slug !== slug));
        setDrafts((prev) => prev.filter((item) => item.slug !== slug));
      } catch (err) {
        setError(err.message || "Устгаж чадсангүй");
      }
    });
  };

  const visible = tab === "drafts" ? drafts : published;
  const pinnedHero = pickFeaturedArticle(published);
  const tabClass = (active) =>
    `border px-4 py-2 text-sm font-semibold transition ${
      active
        ? "border-accent bg-white text-accent"
        : "border-line bg-surface text-ink-soft hover:border-accent hover:text-accent"
    }`;
  const clearPin = (slug) => (prev) =>
    prev.map((row) =>
      row.slug === slug
        ? { ...row, featuredUntil: null, featuredAt: null }
        : row
    );

  return (
    <div>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">Мэдээнүүд</h1>
          <p className="mt-1 text-sm text-muted">
            {tab === "drafts"
              ? `Нийт ${drafts.length} ноорог`
              : `Нийт ${published.length} мэдээ`}
          </p>
        </div>
        <Link
          href="/admin/news/new"
          className="hidden text-sm font-semibold text-accent sm:inline"
        >
          Шинэ мэдээ нэмэх
        </Link>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <button
          type="button"
          className={tabClass(tab === "published")}
          onClick={() => setTab("published")}
        >
          Нийтэлсэн
        </button>
        <button
          type="button"
          className={tabClass(tab === "drafts")}
          onClick={() => setTab("drafts")}
        >
          Ноорог
        </button>
      </div>

      {error && (
        <p className="mb-4 border border-accent/30 bg-accent-soft px-4 py-3 text-sm text-accent-deep">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-muted">Ачаалж байна...</p>
      ) : visible.length === 0 ? (
        <div className="border border-line bg-surface px-6 py-12 text-center">
          <p className="text-muted">
            {tab === "drafts" ? "Ноорог байхгүй байна." : "Мэдээ байхгүй байна."}
          </p>
          {tab === "drafts" && !draftsSupported && (
            <p className="mx-auto mt-3 max-w-md text-sm text-ink-soft">
              Сервер ноорог хараахан хадгалахгүй. «Ноорог хадгалах» товч мэдээ
              нийтлэхгүй.
            </p>
          )}
          {tab === "published" && (
            <Link
              href="/admin/news/new"
              className="mt-4 inline-block text-sm font-semibold text-accent"
            >
              Эхний мэдээг нэмэх →
            </Link>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-paper/60 text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Гарчиг</th>
                <th className="hidden px-4 py-3 font-semibold md:table-cell">
                  Ангилал
                </th>
                <th className="hidden px-4 py-3 font-semibold sm:table-cell">
                  Огноо
                </th>
                <th className="px-4 py-3 font-semibold">Үзсэн</th>
                <th className="px-4 py-3 font-semibold">Үйлдэл</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item.slug} className="border-b border-line/70 last:border-0">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-ink">
                      {item.title}
                      {isDraftArticle(item) && (
                        <span className="ml-2 align-middle text-xs font-semibold uppercase tracking-wide text-accent">
                          Ноорог
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">{item.slug}</p>
                    <FeaturedListBadge
                      item={item}
                      onHome={pinnedHero?.slug === item.slug}
                    />
                    {isScheduled(item) && (
                      <p className="mt-1.5">
                        <ScheduleBadge item={item} />
                      </p>
                    )}
                  </td>
                  <td className="hidden px-4 py-3 text-ink-soft md:table-cell">
                    {item.category}
                  </td>
                  <td className="hidden px-4 py-3 text-muted sm:table-cell">
                    {item.date}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-ink">
                    {formatAdminViewCount(item) ?? (
                      <span className="text-muted" title="Сервер үзэлт хадгалаагүй байна">
                        —
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/admin/news/${item.slug}/edit`}
                        className="text-sm font-medium text-accent hover:underline"
                      >
                        Засах
                      </Link>
                      {!isDraftArticle(item) && (
                        <Link
                          href={`/news/${item.slug}`}
                          className="text-sm text-muted hover:underline"
                          target="_blank"
                        >
                          Харах
                        </Link>
                      )}
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => onDelete(item.slug)}
                        className="text-sm text-accent-deep hover:underline disabled:opacity-50"
                      >
                        Устгах
                      </button>
                      <FeaturedUnpinButton
                        item={item}
                        disabled={isPending}
                        onChanged={(next) => {
                          setPublished(clearPin(next.slug));
                          setDrafts(clearPin(next.slug));
                        }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
