"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createNews, saveNewsDraft } from "@/lib/api";
import { isDraftArticle } from "@/lib/newsVisibility";
import { categories } from "@/lib/newsData";
import NewsForm from "@/components/admin/NewsForm";
import { useToast } from "@/components/admin/Toast";
import { toNewsPayload } from "@/lib/schedule";

function slugify(text) {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

  return base || `news-${Date.now()}`;
}

export default function AdminNewNewsPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [isPending, setPending] = useState(false);

  const onSubmit = async (values) => {
    setPending(true);
    try {
      const slug = values.slug?.trim() || slugify(values.title);
      const created = await createNews({
        ...toNewsPayload({ ...values, slug }),
        status: "published",
        published: true,
      });
      if (isDraftArticle(created)) {
        throw new Error("Сервер мэдээг нийтэлсэнгүй. Ноорог хэвээр үлдлээ.");
      }
      showToast({ message: "Мэдээ амжилттай үүслээ", type: "success" });
      router.push(`/admin/news/${created.slug}/edit`);
      router.refresh();
      return created;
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
      const slug = values.slug?.trim() || slugify(values.title);
      const created = await saveNewsDraft(toNewsPayload({ ...values, slug }));
      showToast({ message: "Ноорог хадгалагдлаа", type: "success" });
      router.push(`/admin/news/${created.slug}/edit`);
      router.refresh();
      return created;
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

  return (
    <div>
      <h1 className="mb-6 font-display text-3xl font-bold text-ink">
        Шинэ мэдээ
      </h1>
      <NewsForm
        categories={categories}
        isPending={isPending}
        submitLabel="Үүсгэх"
        draftKey="new"
        onSubmit={onSubmit}
        onSaveDraft={onSaveDraft}
      />
    </div>
  );
}
