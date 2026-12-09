import Link from "next/link";
import PageShell from "@/components/PageShell";
import { getNewsList } from "@/lib/api";
import { withoutDrafts } from "@/lib/newsVisibility";
import { statesWithArticles } from "@/lib/usPlaces";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Муж | BERS.mn",
  description: "АНУ-ын муж, том хотыг дурдсан мэдээ.",
};

export default async function StateIndexPage() {
  let places = [];
  try {
    places = statesWithArticles(withoutDrafts(await getNewsList()));
  } catch (err) {
    console.error("Failed to load state index:", err.message);
  }

  return (
    <PageShell>
      <header className="mb-8 animate-fade-up border-b border-line/70 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
          United States
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Муж
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-ink-soft sm:text-lg">
          Муж, том хотын нэр дурдагдсан мэдээ. Нэрс англиар.
        </p>
      </header>

      {places.length === 0 ? (
        <p className="border border-line bg-surface/70 px-6 py-12 text-center text-muted">
          Одоогоор муж дурдсан мэдээ алга.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {places.map((place) => (
            <li key={place.slug}>
              <Link
                href={`/state/${place.slug}`}
                className="flex min-h-11 items-baseline justify-between gap-3 border border-line bg-surface px-4 py-3 transition hover:border-accent"
              >
                <span className="font-display text-lg font-bold text-ink">
                  {place.name}
                </span>
                <span className="shrink-0 text-sm text-muted">{place.count} мэдээ</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
