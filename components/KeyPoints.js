export default function KeyPoints({ points }) {
  if (!points?.length) return null;

  return (
    <section
      aria-label="Гол санаа"
      className="mt-6 border border-line bg-surface/80 px-4 py-4 sm:px-5"
    >
      <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
        Гол санаа
      </h2>
      <ul className="mt-3 space-y-2.5">
        {points.map((point, index) => (
          <li
            key={`${index}-${point.slice(0, 24)}`}
            className="flex gap-3 text-sm leading-6 text-ink-soft sm:text-[15px] sm:leading-7"
          >
            <span
              className="mt-[0.55rem] h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
              aria-hidden
            />
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
