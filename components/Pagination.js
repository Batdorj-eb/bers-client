import Link from "next/link";
import { paginationItems } from "@/lib/pagination";

const controlClass =
  "inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1 border px-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-3";

const activeControl =
  "border-line bg-surface text-ink-soft hover:border-accent hover:text-accent";

const disabledControl = "cursor-default border-line/70 bg-surface text-muted/45";

const numberClass =
  "inline-flex h-11 min-w-11 shrink-0 items-center justify-center border px-2 text-sm font-semibold tabular-nums transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function Chevron({ direction }) {
  const path =
    direction === "prev" ? "M10 4.5 5.5 8 10 11.5" : "M6 4.5 10.5 8 6 11.5";
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="h-4 w-4 shrink-0">
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Step({ href, label, direction, disabled, rel }) {
  const className = `${controlClass} ${disabled ? disabledControl : activeControl}`;
  const content = (
    <>
      {direction === "prev" ? <Chevron direction="prev" /> : null}
      <span className="hidden sm:inline">
        {direction === "prev" ? "Өмнөх" : "Дараах"}
      </span>
      {direction === "next" ? <Chevron direction="next" /> : null}
    </>
  );

  if (disabled) {
    return (
      <span className={className} aria-disabled="true" aria-label={label}>
        {content}
      </span>
    );
  }

  return (
    <Link href={href} aria-label={label} rel={rel} className={className}>
      {content}
    </Link>
  );
}

function NumberList({ items, page, hrefFor, className }) {
  return (
    <ol className={`min-w-0 items-center gap-1 ${className}`}>
      {items.map((item, index) =>
        item === "ellipsis" ? (
          <li
            key={`ellipsis-${index}`}
            aria-hidden="true"
            className="inline-flex h-11 w-5 shrink-0 items-center justify-center text-sm text-muted"
          >
            …
          </li>
        ) : (
          <li key={item} className="shrink-0">
            {item === page ? (
              <span
                aria-current="page"
                aria-label={`${item}-р хуудас`}
                className={`${numberClass} border-accent bg-accent text-white`}
              >
                {item}
              </span>
            ) : (
              <Link
                href={hrefFor(item)}
                aria-label={`${item}-р хуудас`}
                className={`${numberClass} border-line bg-surface text-ink-soft hover:border-accent hover:text-accent`}
              >
                {item}
              </Link>
            )}
          </li>
        )
      )}
    </ol>
  );
}

export default function Pagination({ page, pages, hrefFor }) {
  if (!pages || pages <= 1) return null;

  const compact = paginationItems(page, pages, 0);
  const wide = paginationItems(page, pages, 1);
  const sameWindow =
    compact.length === wide.length &&
    compact.every((item, index) => item === wide[index]);

  return (
    <nav aria-label="Хуудаслалт" className="mt-8 w-full min-w-0 max-w-full">
      <p className="sr-only">
        Хуудас {page} / {pages}
      </p>
      <div className="flex w-full min-w-0 max-w-full flex-wrap items-center justify-center gap-1">
        <Step
          href={hrefFor(page - 1)}
          label="Өмнөх хуудас"
          direction="prev"
          rel="prev"
          disabled={page <= 1}
        />
        {sameWindow ? (
          <NumberList
            items={wide}
            page={page}
            hrefFor={hrefFor}
            className="flex"
          />
        ) : (
          <>
            <NumberList
              items={compact}
              page={page}
              hrefFor={hrefFor}
              className="flex sm:hidden"
            />
            <NumberList
              items={wide}
              page={page}
              hrefFor={hrefFor}
              className="hidden sm:flex"
            />
          </>
        )}
        <Step
          href={hrefFor(page + 1)}
          label="Дараах хуудас"
          direction="next"
          rel="next"
          disabled={page >= pages}
        />
      </div>
    </nav>
  );
}
