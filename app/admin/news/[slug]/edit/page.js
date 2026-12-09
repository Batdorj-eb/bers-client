"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getNewsBySlug, saveNewsDraft, updateNews } from "@/lib/api";
import { isDraftArticle } from "@/lib/newsVisibility";
import { categories } from "@/lib/newsData";
import NewsForm from "@/components/admin/NewsForm";
import FeaturedPin from "@/components/admin/FeaturedPin";
import ScheduleBadge from "@/components/admin/ScheduleBadge";
import { useToast } from "@/components/admin/Toast";
import { toNewsPayload } from "@/lib/schedule";

export default function AdminEditNewsPage() {
  const { slug } = useParams();
  const router = useRouter();
  const { showToast } = useToast();
  const [news, setNews] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [isPending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await getNewsBySlug(slug, { includeDrafts: true });
        if (!cancelled) setNews(data);
      } catch (err) {
        if (!cancelled) setLoadError(err.message || "Мэдээ олдсонгүй");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const onSubmit = async (values) => {
    setPending(true);
    try {
      const updated = await updateNews(slug, {
        ...toNewsPayload(values),
        status: "published",
        published: true,
      });
      if (isDraftArticle(updated)) {
        throw new Error("Сервер мэдээг нийтэлсэнгүй. Ноорог хэвээр үлдлээ.");
      }
      showToast({ message: "Мэдээ амжилттай хадгалагдлаа", type: "success" });
      if (updated.slug !== slug) {
        router.replace(`/admin/news/${updated.slug}/edit`);
      } else {
        setNews(updated);
      }
      router.refresh();
      return updated;
    } catch (err) {
      showToast({
        message: err.message || "Хадгалж чадсангүй",
        type: "error",
      });
      throw err;
    } finally {
      setPending(false);
    }
  };

  const onSaveDraft = async (values) => {
    setPending(true);
    try {
      const saved = await saveNewsDraft(toNewsPayload(values), {
        existingSlug: slug,
        previous: news,
      });
      showToast({ message: "Ноорог хадгалагдлаа", type: "success" });
      if (saved.slug !== slug) {
        router.replace(`/admin/news/${saved.slug}/edit`);
      } else {
        setNews(saved);
      }
      router.refresh();
      return saved;
    } catch (err) {
      showToast({
        message: err.message || "Ноорог хадгалж чадсангүй",
        type: "error",
      });
      throw err;
    } finally {
      setPending(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-muted">Ачаалж байна...</p>;
  }

  if (loadError || !news) {
    return (
      <p className="border border-accent/30 bg-accent-soft px-4 py-3 text-sm text-accent-deep">
        {loadError || "Мэдээ олдсонгүй"}
      </p>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-bold text-ink">Мэдээ засах</h1>
        <ScheduleBadge item={news} />
      </div>
      <FeaturedPin news={news} onUpdated={setNews} />
      <NewsForm
        categories={categories}
        initial={news}
        isPending={isPending}
        submitLabel={isDraftArticle(news) ? "Нийтлэх" : "Хадгалах"}
        draftKey={`edit:${slug}`}
        onSubmit={onSubmit}
        onSaveDraft={onSaveDraft}
      />
    </div>
  );
}
