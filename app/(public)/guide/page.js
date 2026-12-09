import Link from "next/link";
import NewsCard from "@/components/NewsCard";
import PageShell from "@/components/PageShell";
import { getNewsList } from "@/lib/api";
import { withoutDrafts } from "@/lib/newsVisibility";
import {
  findGuideTopic,
  guideTopicsPresent,
  selectGuideArticles,
} from "@/lib/livingGuide";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Америкт амьдрах заавар | BERS.mn",
  description:
    "Жолооны үнэмлэх, торгууль, хөдөлмөрийн хөлс, байр түрээслэх, виз, хууль, зуслангийн дүрэм.",
};

const chipClass = (active) =>
  `inline-flex min-h-11 items-center border px-3 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
    active
      ? "border-accent bg-accent-soft text-accent-deep"
      : "border-line bg-surface text-ink-soft hover:border-accent hover:text-accent"
  }`;

export default async function GuidePage({ searchParams }) {
  const { topic: topicParam } = await searchParams;
  const active = findGuideTopic(Array.isArray(topicParam) ? topicParam[0] : topicParam);

  let news = [];
  try {
    news = withoutDrafts(await getNewsList());
  } catch (err) {
    console.error("Failed to load guide:", err.message);
  }

  const topics = guideTopicsPresent(news);
  const picked = selectGuideArticles(news, { topicId: active?.id });
  const groups = [];
  for (const item of picked) {
    const id = item.topic?.id || "other";
    let group = groups.find((entry) => entry.id === id);
    if (!group) {
      group = {
        id,
        label: item.topic?.label || "Бусад заавар",
        articles: [],
      };
      groups.push(group);
    }
    group.articles.push(item.article);
  }

  return (
    <PageShell>
      <header className="mb-8 animate-fade-up border-b border-line/70 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
          Заавар
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Америкт амьдрах заавар
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-ink-soft sm:text-lg">
          Жолооны үнэмлэх, торгууль, хөдөлмөрийн хөлс, байр түрээслэх, виз, хууль,
          зуслангийн дүрэм.
        </p>
        {topics.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Сэдэв">
            <li>
              <Link href="/guide" className={chipClass(!active)} aria-current={!active ? "page" : undefined}>
                Бүгд
              </Link>
            </li>
            {topics.map((topic) => (
              <li key={topic.id}>
                <Link
                  href={`/guide?topic=${topic.id}`}
                  className={chipClass(active?.id === topic.id)}
                  aria-current={active?.id === topic.id ? "page" : undefined}
                >
                  {topic.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </header>

      {groups.length === 0 ? (
        <p className="border border-line bg-surface/70 px-6 py-12 text-center text-muted">
          Одоогоор тохирох мэдээ алга.
        </p>
      ) : (
        <div className="flex flex-col gap-10">
          {groups.map((group) => (
            <section key={group.id}>
              <h2 className="section-title mb-5 text-xl sm:text-2xl">{group.label}</h2>
              <div className="flex flex-col gap-5">
                {group.articles.map((item) => (
                  <NewsCard key={item.slug} news={item} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </PageShell>
  );
}
