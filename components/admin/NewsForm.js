"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { uploadImage } from "@/lib/api";
import { useAuth } from "@/components/admin/AuthProvider";
import ScheduleBadge from "@/components/admin/ScheduleBadge";
import {
  denverLocalToIso,
  denverPartsFromIso,
  denverToday,
  isScheduled,
} from "@/lib/schedule";
import {
  clearEditorDraft,
  editorFieldsEqual,
  readEditorDraftSnapshot,
  useEditorDraft,
  writeEditorDraft,
} from "@/lib/editorDraft";
import { isDraftArticle } from "@/lib/newsVisibility";

const HISTORY_LIMIT = 50;

function slugifyTitle(value) {
  const base = value
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  return base || `news-${Date.now()}`;
}

function applyField(current, key, value, lockSlug) {
  const next = { ...current, [key]: value };
  if (key === "title" && !lockSlug) {
    next.slug = slugifyTitle(value);
  }
  return next;
}

function keyPointsField(initial) {
  const value = initial?.keyPoints ?? initial?.key_points ?? "";
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean).join("\n");
  }
  return typeof value === "string" ? value : "";
}

function formFromInitial(initial, categories) {
  const scheduled = initial?.publishAt ? denverPartsFromIso(initial.publishAt) : null;
  return {
    title: initial?.title || "",
    slug: initial?.slug || "",
    categorySlug: initial?.categorySlug || categories[0]?.slug || "",
    summary: initial?.summary || "",
    keyPoints: keyPointsField(initial),
    content: initial?.content || "",
    image: initial?.image || "",
    date: scheduled?.date || initial?.date || denverToday(),
    publishTime: scheduled?.time || "",
  };
}

function scheduleDraft(form) {
  if (!form.publishTime) return { item: null, note: "Шууд нийтэлнэ." };
  try {
    const item = { publishAt: denverLocalToIso(`${form.date}T${form.publishTime}`) };
    if (!isScheduled(item)) return { item: null, note: "Шууд нийтэлнэ." };
    return { item, note: "" };
  } catch (err) {
    return { item: null, note: err.message || "Огноо, цаг буруу байна." };
  }
}

function ImageUploadField({
  label,
  value,
  onChange,
  previewClassName = "aspect-[4/3] w-full object-cover",
  boxClassName = "aspect-[4/3]",
  disabled,
}) {
  const fileRef = useRef(null);
  const [imageError, setImageError] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [isUploading, startUpload] = useTransition();
  const showPreview = Boolean(value) && !imageError;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setUploadError("Зөвхөн зураг оруулна");
      e.target.value = "";
      return;
    }

    setUploadError("");
    setImageError(false);
    startUpload(async () => {
      try {
        const data = await uploadImage(file);
        if (data?.url) onChange(data.url);
        else setUploadError("Upload амжилтгүй");
      } catch (err) {
        setUploadError(err.message || "Upload амжилтгүй");
      } finally {
        if (fileRef.current) fileRef.current.value = "";
      }
    });
  };

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-ink-soft">{label}</p>
      <div className="grid gap-4 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-start">
        <div
          className={`overflow-hidden border border-line bg-paper ${
            boxClassName.includes("rounded-full") ? "rounded-full" : ""
          }`}
        >
          {showPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt={label}
              className={previewClassName}
              onError={() => setImageError(true)}
            />
          ) : (
            <div
              className={`flex items-center justify-center px-3 text-center text-xs text-muted ${boxClassName}`}
            >
              {value ? "Алдаатай зураг" : "Зураг байхгүй"}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label className="inline-flex cursor-pointer items-center justify-center border border-dashed border-line bg-white px-4 py-2.5 text-sm font-medium text-ink-soft transition hover:border-accent hover:text-accent">
            {isUploading ? "Upload хийж байна..." : "Зураг сонгох"}
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              disabled={disabled || isUploading}
              onChange={handleFileChange}
            />
          </label>
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setImageError(false);
                setUploadError("");
              }}
              disabled={disabled || isUploading}
              className="text-left text-sm text-accent-deep hover:underline disabled:opacity-50"
            >
              Зураг арилгах
            </button>
          )}
          {uploadError && <p className="text-sm text-accent-deep">{uploadError}</p>}
        </div>
      </div>
    </div>
  );
}

export default function NewsForm({
  categories,
  initial,
  onSubmit,
  onSaveDraft,
  isPending,
  submitLabel = "Хадгалах",
  draftKey,
}) {
  const router = useRouter();
  const { user } = useAuth();
  const [baseline, setBaseline] = useState(() =>
    formFromInitial(initial, categories)
  );
  const [edits, setEdits] = useState(null);
  const [ignoredStored, setIgnoredStored] = useState(false);
  const [history, setHistory] = useState([]);
  const [action, setAction] = useState(null);
  const stored = useEditorDraft(draftKey);
  const restored = useMemo(() => {
    if (ignoredStored || !stored || editorFieldsEqual(stored, baseline)) return null;
    const categoryOk = categories.some((cat) => cat.slug === stored.categorySlug);
    if (categoryOk) return stored;
    return { ...stored, categorySlug: baseline.categorySlug };
  }, [ignoredStored, stored, baseline, categories]);
  const form = edits ?? restored ?? baseline;
  const formRef = useRef(form);
  const baselineRef = useRef(baseline);
  const lastEditedKey = useRef(null);
  const busy = Boolean(isPending || action);
  const serverDraft = isDraftArticle(initial);

  useEffect(() => {
    formRef.current = form;
    baselineRef.current = baseline;
  }, [form, baseline]);

  const setField = (key, value) => {
    const current = formRef.current;
    const next = applyField(current, key, value, Boolean(initial?.slug));
    if (editorFieldsEqual(current, next)) return;
    if (lastEditedKey.current !== key) {
      setHistory((prev) => [...prev.slice(-(HISTORY_LIMIT - 1)), current]);
      lastEditedKey.current = key;
    }
    formRef.current = next;
    setEdits(next);
  };

  const undo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    lastEditedKey.current = null;
    formRef.current = previous;
    setHistory(history.slice(0, -1));
    setEdits(previous);
  };

  const confirmLeave = (message) => {
    if (editorFieldsEqual(formRef.current, baselineRef.current)) return true;
    return window.confirm(message);
  };

  const goToList = () => {
    if (!confirmLeave("Хадгалаагүй өөрчлөлт байна. Жагсаалт руу буцах уу?")) return;
    router.push("/admin");
  };

  useEffect(() => {
    if (!draftKey || isPending || action) return undefined;
    const current = readEditorDraftSnapshot(draftKey);
    if (editorFieldsEqual(form, baseline)) {
      if (current) clearEditorDraft(draftKey);
      return undefined;
    }
    if (current && editorFieldsEqual(current, form)) return undefined;
    const timer = window.setTimeout(() => {
      writeEditorDraft(draftKey, form);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [form, baseline, draftKey, isPending, action]);

  useEffect(() => {
    const onBeforeUnload = (event) => {
      if (editorFieldsEqual(formRef.current, baselineRef.current)) return;
      event.preventDefault();
      event.returnValue = "";
    };
    const onClick = (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target.closest?.("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      if (editorFieldsEqual(formRef.current, baselineRef.current)) return;
      if (!window.confirm("Хадгалаагүй өөрчлөлт байна. Энэ хуудсаас гарах уу?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  const revertLocal = () => {
    clearEditorDraft(draftKey);
    formRef.current = baselineRef.current;
    lastEditedKey.current = null;
    setEdits(null);
    setHistory([]);
    setIgnoredStored(true);
  };

  const rememberSaved = (saved) => {
    const next = saved ? formFromInitial(saved, categories) : { ...formRef.current };
    formRef.current = next;
    baselineRef.current = next;
    lastEditedKey.current = null;
    setBaseline(next);
    setEdits(null);
    setHistory([]);
    setIgnoredStored(true);
    clearEditorDraft(draftKey);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAction("publish");
    try {
      const saved = await onSubmit(form);
      rememberSaved(saved);
    } catch {
      // The parent page shows the error.
    } finally {
      setAction(null);
    }
  };

  const handleSaveDraft = async () => {
    setAction("draft");
    try {
      const saved = await onSaveDraft(form);
      if (saved) rememberSaved(saved);
    } catch {
      // The parent page shows the error.
    } finally {
      setAction(null);
    }
  };

  const fieldClass =
    "mt-1.5 w-full border border-line bg-white px-3 py-2 text-sm text-ink outline-none transition focus:border-accent";

  const authorName = initial?.author || user?.name || "—";
  const authorImage = initial?.authorImage || user?.image || "";
  const schedule = scheduleDraft(form);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-line bg-paper/60 px-4 py-3 text-sm text-ink-soft">
        <div className="min-w-0">
          {serverDraft && (
            <p className="font-medium text-ink">
              Энэ мэдээ ноорог. Нийтэд харагдахгүй.
            </p>
          )}
          <p>
            «Ноорог хадгалах» дарвал мэдээ нийтлэгдэхгүй. «{submitLabel}» дарвал
            хоосон эсвэл өнгөрсөн Денверийн цаг шууд нийтлэнэ, ирээдүйн цаг товлоно.
            Хөтөч дээрх хуулбар зөвхөн энэ төхөөрөмж дээр сэргээнэ.
          </p>
          {restored && !edits && (
            <p className="mt-1 font-medium text-ink">
              Энэ хөтөч дээр үлдсэн ноорог сэргээгдлээ.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={revertLocal}
          disabled={busy}
          className="shrink-0 border border-line bg-white px-3 py-1.5 text-sm font-semibold text-ink transition hover:border-accent hover:text-accent disabled:opacity-50"
        >
          Хөтчийн ноорог цэвэрлэх
        </button>
      </div>
      <div className="flex items-center gap-3 border border-line bg-paper/50 px-4 py-3">
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-line bg-white">
          {authorImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={authorImage} alt={authorName} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-muted">
              {String(authorName).slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted">Нийтлэгч</p>
          <p className="truncate text-sm font-semibold text-ink">{authorName}</p>
          <p className="text-xs text-muted">
            Нэр/зургийг Хэрэглэгчид хэсгээс засна
          </p>
        </div>
      </div>

      <label className="block text-sm font-medium text-ink-soft">
        Гарчиг *
        <input
          required
          className={fieldClass}
          value={form.title}
          onChange={(e) => setField("title", e.target.value)}
        />
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium text-ink-soft">
          Slug *
          <input
            required
            className={fieldClass}
            value={form.slug}
            onChange={(e) => setField("slug", e.target.value)}
            placeholder="my-article-slug"
          />
        </label>

        <label className="block text-sm font-medium text-ink-soft">
          Ангилал *
          <select
            required
            className={fieldClass}
            value={form.categorySlug}
            onChange={(e) => setField("categorySlug", e.target.value)}
          >
            {categories.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block min-w-0 text-sm font-medium text-ink-soft">
          Огноо
          <input
            type="date"
            className={fieldClass}
            value={form.date}
            onChange={(e) => setField("date", e.target.value)}
          />
        </label>
        <label className="block min-w-0 text-sm font-medium text-ink-soft">
          Цаг (Денвер)
          <input
            type="time"
            className={fieldClass}
            value={form.publishTime}
            onChange={(e) => setField("publishTime", e.target.value)}
          />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
        {schedule.item ? <ScheduleBadge item={schedule.item} /> : <span>{schedule.note}</span>}
        {form.publishTime && (
          <button
            type="button"
            onClick={() => setField("publishTime", "")}
            className="text-sm text-accent-deep hover:underline"
          >
            Цаг арилгах
          </button>
        )}
      </div>
      <p className="-mt-3 text-xs text-muted">
        Хоосон эсвэл өнгөрсөн цаг шууд нийтэлнэ. Ирээдүй бол товлоно. Ноорог хадгалах нь нийтлэхгүй.
      </p>

      <ImageUploadField
        label="Мэдээний зураг"
        value={form.image}
        onChange={(url) => setField("image", url)}
        disabled={busy}
        boxClassName="aspect-[4/3]"
        previewClassName="aspect-[4/3] w-full object-cover"
      />

      <label className="block text-sm font-medium text-ink-soft">
        Товч агуулга
        <textarea
          rows={3}
          className={fieldClass}
          value={form.summary}
          onChange={(e) => setField("summary", e.target.value)}
        />
      </label>

      <label className="block text-sm font-medium text-ink-soft">
        Гол санаа
        <textarea
          rows={3}
          className={fieldClass}
          value={form.keyPoints}
          onChange={(e) => setField("keyPoints", e.target.value)}
          placeholder="Нэг мөрөнд нэг санаа"
        />
        <span className="mt-1 block text-xs font-normal text-muted">
          Заавал биш. Сервер хадгалаагүй бол хуудас эхний өгүүлбэрээс гаргана.
        </span>
      </label>

      <label className="block text-sm font-medium text-ink-soft">
        Дэлгэрэнгүй агуулга
        <textarea
          rows={10}
          className={fieldClass}
          value={form.content}
          onChange={(e) => setField("content", e.target.value)}
        />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={undo}
            disabled={busy || history.length === 0}
            title="Сүүлийн засвар буцаах"
            className="border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-accent hover:text-accent disabled:opacity-50"
          >
            Буцах
          </button>
          <button
            type="button"
            onClick={goToList}
            disabled={busy}
            className="border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-accent hover:text-accent disabled:opacity-50"
          >
            Жагсаалт руу
          </button>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={busy}
            className="border border-accent bg-white px-5 py-2.5 text-sm font-semibold text-accent transition hover:bg-accent-soft disabled:opacity-60"
          >
            {action === "draft" ? "Хадгалж байна..." : "Ноорог хадгалах"}
          </button>
          <button
            type="submit"
            disabled={busy}
            className="bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-deep disabled:opacity-60"
          >
            {action === "publish" ? "Хадгалж байна..." : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
