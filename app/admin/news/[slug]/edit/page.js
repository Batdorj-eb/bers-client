"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getNewsBySlug, updateNews } from "@/lib/api";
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
        const data = await getNewsBySlug(slug, { auth: true });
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
      const updated = await updateNews(slug, toNewsPayload(values));
      showToast({ message: "Мэдээ амжилттай хадгалагдлаа", type: "success" });
      if (updated.slug !== slug) {
        router.replace(`/admin/news/${updated.slug}/edit`);
      } else {
        setNews(updated);
      }
      router.refresh();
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
        submitLabel="Хадгалах"
        draftKey={`edit:${slug}`}
        onSubmit={onSubmit}
      />
    </div>
  );
}
