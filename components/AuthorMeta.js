import Link from "next/link";
import AuthorAvatar from "@/components/AuthorAvatar";
import { author, formatPublishedLabel } from "@/lib/author";

export default function AuthorMeta({ date }) {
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
        <p className="mt-0.5 pl-3.5 text-xs leading-snug text-muted sm:text-[13px]">
          {formatPublishedLabel(date)}
        </p>
      </div>
    </div>
  );
}
