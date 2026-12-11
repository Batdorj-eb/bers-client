import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import NewsCard from "@/components/NewsCard";
import PageShell from "@/components/PageShell";
import Pagination from "@/components/Pagination";
import StateChips from "@/components/StateChips";
import { categories, getCategoryBySlug } from "@/lib/newsData";
import { getNewsList } from "@/lib/api";
import { withoutDrafts } from "@/lib/newsVisibility";
import {
  articlesForPage,
  categoryPageHref,
  categoryPageRedirect,
  resolveCategoryPage,
} from "@/lib/pagination";
import {
  categoryDocumentTitle,
  categoryKeywords,
  categoryMetaDescription,
} from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { statesWithArticles } from "@/lib/usPlaces";

const loadCategoryItems = cache(async (slug) => {
  try {
    return withoutDrafts(await getNewsList({ category: slug }));
  } catch (err) {
    console.error("Failed to load category news:", err.message);
    return [];
  }
});

function categoryCanonicalUrl(slug, page) {
  return `${SITE_URL}${categoryPageHref(slug, page)}`;
}

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return categories.map((cat) => ({ slug: cat.slug }));
}

export async function generateMetadata({ params, searchParams }) {
  const { slug } = await params;
  const query = await searchParams;
  const category = getCategoryBySlug(slug);
  if (!category) return { title: "Ангилал олдсонгүй" };

  const items = await loadCategoryItems(category.slug);
  const { page, pages } = resolveCategoryPage(query?.page, items.length);
  const title =
    page > 1
      ? `${categoryDocumentTitle(category)} — ${page}-р хуудас`
      : categoryDocumentTitle(category);
  const description = categoryMetaDescription(category);
  const url = categoryCanonicalUrl(category.slug, page);
  return {
    title,
    description,
    keywords: categoryKeywords(category),
    alternates: { canonical: url },
    pagination: {
      previous: page > 1 ? categoryCanonicalUrl(category.slug, page - 1) : null,
      next: page < pages ? categoryCanonicalUrl(category.slug, page + 1) : null,
    },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      locale: "mn_MN",
      siteName: SITE_NAME,
    },
  };
}

export default async function CategoryPage({ params, searchParams }) {
  const { slug } = await params;
  const query = await searchParams;
  const category = getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const items = await loadCategoryItems(category.slug);
  const { page, pages } = resolveCategoryPage(query?.page, items.length);
  const redirectTo = categoryPageRedirect(
    category.slug,
    query?.page,
    items.length
  );
  if (redirectTo) redirect(redirectTo);

  const visible = articlesForPage(items, page);

  return (
    <PageShell showMidAd>
      <header className="mb-8 animate-fade-up border-b border-line/70 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
          {category.english || "Ангилал"}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {category.name}
        </h1>
        {category.description && (
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-ink-soft sm:text-lg">
            {category.description}
          </p>
        )}
        <p className="mt-3 text-sm text-muted">{items.length} мэдээ олдлоо</p>
        <StateChips states={statesWithArticles(items)} />
      </header>

      {items.length === 0 ? (
        <p className="border border-line bg-surface/70 px-6 py-12 text-center text-muted">
          Энэ ангилалд одоогоор мэдээ байхгүй байна.
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-5">
            {visible.map((news) => (
              <NewsCard key={news.slug} news={news} />
            ))}
          </div>
          <Pagination
            page={page}
            pages={pages}
            hrefFor={(number) => categoryPageHref(category.slug, number)}
          />
        </>
      )}
    </PageShell>
  );
}
