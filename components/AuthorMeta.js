import { ARTICLE_AUTHOR_NAME } from "@/lib/site";

const AUTHOR_IMAGE = "/authors/rey.jpg";

function formatPublishedLabel(dateStr) {
  if (!dateStr) return "";

  const published = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(published.getTime())) return dateStr;

  const now = new Date();
  const diffMs = now.getTime() - published.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffHours < 1) return "Нийтэлсэн саяхан";
  if (diffHours < 24) return `Нийтэлсэн ${diffHours} цагийн өмнө`;
  if (diffDays < 7) return `Нийтэлсэн ${diffDays} өдрийн өмнө`;

  return `Нийтэлсэн ${dateStr}`;
}

export default function AuthorMeta({ date }) {
  return (
    <div className="mt-5 flex items-center gap-3 sm:mt-6">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={AUTHOR_IMAGE}
        alt=""
        width={56}
        height={56}
        className="h-12 w-12 shrink-0 rounded-full object-cover sm:h-14 sm:w-14"
      />
      <div className="min-w-0">
        <span className="mb-1.5 block h-1 w-5 rounded-full bg-accent" aria-hidden />
        <p className="text-[15px] font-bold leading-snug tracking-wide text-ink sm:text-base">
          {ARTICLE_AUTHOR_NAME}
        </p>
        <p className="mt-0.5 text-sm text-muted">{formatPublishedLabel(date)}</p>
      </div>
    </div>
  );
}
