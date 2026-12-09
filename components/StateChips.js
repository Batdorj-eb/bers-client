import Link from "next/link";

export default function StateChips({ states, activeSlug = "", limit = 8 }) {
  if (!states?.length) return null;
  const shown = states.slice(0, limit);

  return (
    <nav aria-label="Муж" className="mt-5">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
          Муж
        </p>
        <Link
          href="/state"
          className="text-sm font-semibold text-ink-soft transition hover:text-accent"
        >
          Бүх муж
        </Link>
      </div>
      <ul className="flex flex-wrap gap-2">
        {shown.map((place) => {
          const active = place.slug === activeSlug;
          return (
            <li key={place.slug}>
              <Link
                href={`/state/${place.slug}`}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center border px-3 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  active
                    ? "border-accent bg-accent-soft text-accent-deep"
                    : "border-line bg-surface text-ink-soft hover:border-accent hover:text-accent"
                }`}
              >
                {place.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
