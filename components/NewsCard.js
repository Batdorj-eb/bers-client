import Link from "next/link";
import ArticleFacts from "@/components/ArticleFacts";
import AuthorAvatar from "@/components/AuthorAvatar";
import ContentImage from "@/components/ContentImage";
import { author } from "@/lib/author";
import AdminEditLink from "@/components/AdminEditLink";

export default function NewsCard({ news }) {
  return (
    <article className="group grid overflow-hidden border-b border-line/80 pb-5 sm:grid-cols-[220px_minmax(0,1fr)] sm:gap-5 sm:border-b-0 sm:pb-0">
      <Link
        href={`/news/${news.slug}`}
        className="relative aspect-[16/10] overflow-hidden bg-paper-deep sm:aspect-[4/3] sm:rounded-sm"
      >
        <ContentImage
          src={news.image}
          alt={news.title}
          className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.04]"
        />
      </Link>

      <div className="flex flex-1 flex-col justify-center pt-3 sm:pt-0">
        <Link href={`/news/${news.slug}`} className="block">
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
            {news.category}
          </span>
          <h2 className="font-display text-xl font-bold leading-snug tracking-tight text-ink transition group-hover:text-accent sm:text-[1.35rem]">
            {news.title}
          </h2>
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
            {news.summary}
          </p>
        </Link>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted/80">
            <span className="inline-flex min-w-0 items-center gap-2">
              <AuthorAvatar />
              <span className="truncate">{author.name}</span>
            </span>
            <ArticleFacts news={news} />
          </p>
          <AdminEditLink slug={news.slug} />
        </div>
      </div>
    </article>
  );
}
