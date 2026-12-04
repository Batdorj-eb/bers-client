"use client";

import { useState } from "react";
import { setNewsFeature } from "@/lib/api";
import { useToast } from "@/components/admin/Toast";
import {
  DEFAULT_FEATURE_DAYS,
  FEATURE_DAY_OPTIONS,
  FEATURE_UNSUPPORTED_MESSAGE,
  featureUntilFromChoice,
  featureWasSaved,
  formatFeatureUntil,
  isFeaturedActive,
  messageForFeatureError,
} from "@/lib/featured";

function todayInputValue(now = new Date()) {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function choiceError(choice) {
  try {
    featureUntilFromChoice(choice);
    return "";
  } catch (err) {
    return err.message || "Дуусах огноо сонгоно уу.";
  }
}

export function FeaturedListBadge({ item, onHome = false }) {
  if (!isFeaturedActive(item)) return null;
  const until = formatFeatureUntil(item.featuredUntil);
  return (
    <p className="mt-1.5 max-w-full text-xs font-semibold leading-snug text-accent-deep">
      <span className="inline-block max-w-full bg-accent-soft px-2 py-1 break-words">
        Онцлох · {until} хүртэл{onHome ? " · нүүрэнд" : ""}
      </span>
    </p>
  );
}

export function FeaturedUnpinButton({ item, disabled = false, onChanged }) {
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);
  if (!isFeaturedActive(item)) return null;

  const onClick = () => {
    if (pending || disabled) return;
    if (!window.confirm("Энэ мэдээний онцлохыг болих уу?")) return;
    setPending(true);
    setNewsFeature(item.slug, { featuredUntil: null, featuredAt: null })
      .then((saved) => {
        if (!featureWasSaved(saved, null)) {
          showToast({ message: FEATURE_UNSUPPORTED_MESSAGE, type: "error" });
          return;
        }
        onChanged?.({
          slug: item.slug,
          featuredUntil: null,
          featuredAt: null,
        });
        showToast({ message: "Онцлохоо болилоо", type: "success" });
      })
      .catch((err) => {
        showToast({ message: messageForFeatureError(err), type: "error" });
      })
      .finally(() => setPending(false));
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || pending}
      className="text-left text-sm font-medium text-accent-deep hover:underline disabled:opacity-50"
    >
      {pending ? "Болиж байна..." : "Онцлохыг болих"}
    </button>
  );
}

export default function FeaturedPin({ news, onUpdated }) {
  const { showToast } = useToast();
  const [mode, setMode] = useState("days");
  const [days, setDays] = useState(DEFAULT_FEATURE_DAYS);
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const active = isFeaturedActive(news);
  const choice = { mode, days, endDate };
  let preview = "";
  if (mode === "days" || endDate) {
    try {
      preview = formatFeatureUntil(featureUntilFromChoice(choice));
    } catch {
      preview = "";
    }
  }

  const apply = async (featuredUntil, featuredAt, successMessage) => {
    setPending(true);
    setError("");
    try {
      const saved = await setNewsFeature(news.slug, { featuredUntil, featuredAt });
      if (!featureWasSaved(saved, featuredUntil)) {
        setError(FEATURE_UNSUPPORTED_MESSAGE);
        showToast({ message: FEATURE_UNSUPPORTED_MESSAGE, type: "error" });
        return;
      }
      onUpdated?.({
        ...news,
        featuredUntil: saved.featuredUntil ?? null,
        featuredAt: featuredUntil == null ? null : saved.featuredAt || featuredAt,
      });
      showToast({ message: successMessage, type: "success" });
    } catch (err) {
      const message = messageForFeatureError(err);
      setError(message);
      showToast({ message, type: "error" });
    } finally {
      setPending(false);
    }
  };

  const onPin = () => {
    const problem = choiceError(choice);
    if (problem) {
      setError(problem);
      return;
    }
    const featuredAt = new Date().toISOString();
    const featuredUntil = featureUntilFromChoice({ ...choice, now: new Date(featuredAt) });
    apply(featuredUntil, featuredAt, "Нүүр хуудсанд онцоллоо");
  };

  const onUnpin = () => {
    if (!window.confirm("Энэ мэдээний онцлохыг болих уу?")) return;
    apply(null, null, "Онцлохоо болилоо");
  };

  const dayClass = (selected) =>
    `flex min-h-11 cursor-pointer items-center justify-center border px-3 py-2 text-sm font-semibold transition ${
      selected
        ? "border-accent bg-accent-soft text-accent-deep"
        : "border-line bg-white text-ink-soft hover:border-accent"
    }`;

  return (
    <section
      aria-labelledby="feature-pin-heading"
      className="mb-6 border border-line bg-surface p-4 sm:p-5"
    >
      <h2 id="feature-pin-heading" className="font-display text-2xl font-bold text-ink">
        Онцлох
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Энэ мэдээг нүүр хуудасны том хэсэгт гаргана. Хугацаа дуусмагц хамгийн шинэ
        мэдээ автоматаар буцаж гарна. Хэд хэдэн мэдээ онцлох үед хамгийн сүүлд
        онцолсон нь гарна.
      </p>

      <p className="mt-4 border border-line bg-paper/60 px-3 py-2.5 text-sm text-ink">
        {active
          ? `Нүүрэнд гарч байна · ${formatFeatureUntil(news.featuredUntil)} хүртэл.`
          : news?.featuredUntil
            ? "Өмнөх онцлох хугацаа дууссан. Хамгийн шинэ мэдээ гарна."
            : "Одоогоор онцлоогүй."}
      </p>

      <fieldset className="mt-4" disabled={pending}>
        <legend className="text-sm font-medium text-ink-soft">Хугацаа</legend>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {FEATURE_DAY_OPTIONS.map((option) => {
            const selected = mode === "days" && days === option;
            return (
              <label key={option} className={dayClass(selected)}>
                <input
                  type="radio"
                  name="feature-span"
                  className="sr-only"
                  checked={selected}
                  onChange={() => {
                    setMode("days");
                    setDays(option);
                    setError("");
                  }}
                />
                {option} хоног
              </label>
            );
          })}
        </div>

        <label
          className={`mt-2 flex min-h-11 cursor-pointer items-center gap-2 border px-3 py-2 text-sm font-semibold ${
            mode === "date"
              ? "border-accent bg-accent-soft text-accent-deep"
              : "border-line bg-white text-ink-soft"
          }`}
        >
          <input
            type="radio"
            name="feature-span"
            checked={mode === "date"}
            onChange={() => {
              setMode("date");
              setError("");
            }}
          />
          Дуусах огноо
        </label>
        {mode === "date" && (
          <input
            type="date"
            value={endDate}
            min={todayInputValue()}
            onChange={(event) => {
              setEndDate(event.target.value);
              setError("");
            }}
            className="mt-2 w-full min-h-11 border border-line bg-white px-3 py-2 text-base text-ink outline-none focus:border-accent"
          />
        )}
      </fieldset>

      {preview && (
        <p className="mt-3 text-sm text-ink-soft">Сонгосон хугацаа: {preview} хүртэл</p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-accent-deep">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
        {active && (
          <button
            type="button"
            onClick={onUnpin}
            disabled={pending}
            className="min-h-11 border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-accent hover:text-accent disabled:opacity-50"
          >
            Онцлохоо болих
          </button>
        )}
        <button
          type="button"
          onClick={onPin}
          disabled={pending}
          className="min-h-11 bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-deep disabled:opacity-60"
        >
          {pending ? "Хадгалж байна..." : "Онцлох"}
        </button>
      </div>
    </section>
  );
}
