import Link from "next/link";

const linkClass =
  "inline-flex border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink-soft transition hover:border-accent hover:text-accent";
const textClass =
  "inline-flex border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink-soft";

export default function ArticleTags({ tags }) {
  if (!tags?.length) return null;

  return (
    <ul aria-label="Сэдэв" className="mt-8 flex flex-wrap gap-2">
      {tags.map((tag) => (
        <li key={tag.label}>
          {tag.href ? (
            <Link href={tag.href} className={linkClass}>
              {tag.label}
            </Link>
          ) : (
            <span className={textClass}>{tag.label}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
