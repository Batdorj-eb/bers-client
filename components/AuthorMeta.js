import Link from "next/link";
import ArticleFacts from "@/components/ArticleFacts";
import AuthorAvatar from "@/components/AuthorAvatar";
import { author } from "@/lib/author";

export default function AuthorMeta({ news }) {
  return (
    <div className="mt-4 flex items-center gap-3">
      <AuthorAvatar size="md" />
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-0.5 shrink-0 rounded-sm bg-accent" aria-hidden />
          <Link
            href={author.path}
            className="text-sm font-bold leading-tight text-ink transition hover:text-accent sm:text-[15px]"
          >
            {author.name}
          </Link>
        </div>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 pl-3.5 text-xs leading-snug text-muted sm:text-[13px]">
          <ArticleFacts news={news} />
        </p>
      </div>
    </div>
  );
}
