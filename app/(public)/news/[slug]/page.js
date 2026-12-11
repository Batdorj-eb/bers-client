import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import Link from "next/link";
import { categories } from "@/lib/newsData";
import { getAds, getNewsBySlug, getNewsList } from "@/lib/api";
import { isDraftArticle, withoutDrafts } from "@/lib/newsVisibility";
import { author } from "@/lib/author";
import { extractKeyPoints } from "@/lib/keyPoints";
import { selectRelatedArticles } from "@/lib/relatedNews";
import { articleTags, buildArticleStructuredData, jsonLdString } from "@/lib/seo";
import { formatScheduleLabel, isScheduled } from "@/lib/schedule";
import { articlePageUrl } from "@/lib/shareLinks";
import { probeRemoteImage } from "@/lib/ogImage";
import {
  articleSocialMetadata,
  displayImageUrl,
  LOGO_URL,
  SITE_NAME,
  SITE_URL,
  toAbsoluteHttps,
} from "@/lib/site";
import NewsCard from "@/components/NewsCard";
import AuthorMeta from "@/components/AuthorMeta";
import ArticleTags from "@/components/ArticleTags";
import PageShell from "@/components/PageShell";
import AdSlot from "@/components/AdSlot";
import CommentSection from "@/components/CommentSection";
import NewsletterSignup from "@/components/NewsletterSignup";
import AdminEditLink from "@/components/AdminEditLink";
import KeyPoints from "@/components/KeyPoints";
import RecordArticleView from "@/components/RecordArticleView";
import ShareBar from "@/components/ShareBar";
import ContentImage from "@/components/ContentImage";

export const dynamic = "force-dynamic";

async function staffToken() {
  const jar = await cookies();
  const value = jar.get("bers_admin_token")?.value;
  if (!value) return null;
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

function isSourceHeading(text) {
  return /^эх\s+сурвалж(?=$|[\s:;,.])/i.test(text);
}

function isImageCredit(text) {
  return /^зураг(?=$|[\s:;,.])/i.test(text);
}

function splitArticleContent(content) {
  const paragraphs = String(content || "")
    .split("\n")
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  let sourceIndex = -1;
  for (let i = paragraphs.length - 1; i >= 0; i -= 1) {
    if (isSourceHeading(paragraphs[i])) {
      sourceIndex = i;
      break;
    }
  }

  if (
    sourceIndex === -1 &&
    paragraphs.length > 0 &&
    isImageCredit(paragraphs[paragraphs.length - 1])
  ) {
    sourceIndex = paragraphs.length - 1;
  }

  if (sourceIndex === -1) {
    return { body: paragraphs, attribution: [] };
  }

  return {
    body: paragraphs.slice(0, sourceIndex),
    attribution: paragraphs.slice(sourceIndex),
  };
}

function ArticleBody({ content }) {
  const { body, attribution } = splitArticleContent(content);

  return (
    <>
      {body.length > 0 && (
        <div className="prose-news mt-6 max-w-none text-base leading-8 text-ink-soft sm:text-[1.05rem] sm:leading-8">
          {body.map((paragraph, index) => (
            <p key={index} className="news-body">
              {paragraph}
            </p>
          ))}
        </div>
      )}
      {attribution.length > 0 && (
        <div className="source-note mt-8 space-y-1 border-t border-line/70 pt-4 text-left font-display text-[0.95rem] leading-7 italic break-words text-muted">
          {attribution.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      )}
    </>
  );
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  try {
    const token = await staffToken();
    const news = await getNewsBySlug(slug, token ? { token } : {});
    if (!news || isDraftArticle(news)) return { title: "Мэдээ олдсонгүй" };
    const metadata = await articleSocialMetadata(news, slug);
    if (!isScheduled(news)) return metadata;
    return { ...metadata, robots: { index: false, follow: false } };
  } catch {
    return { title: "Мэдээ олдсонгүй" };
  }
}

export default async function NewsDetailPage({ params }) {
  const { slug } = await params;

  let news = null;
  let ads = {};
  const token = await staffToken();
  try {
    news = await getNewsBySlug(slug, token ? { token } : {});
  } catch {
    news = null;
  }

  if (!news || isDraftArticle(news)) {
    notFound();
  }

  const category =
    categories.find((c) => c.slug === news.categorySlug) ||
    categories.find((c) => c.name === news.category);

  let moreNews = [];
  try {
    const [list, adsData] = await Promise.all([
      getNewsList({ category: news.categorySlug, limit: 8 }),
      getAds().catch(() => ({})),
    ]);
    ads = adsData || {};
    const pool = withoutDrafts(list);
    moreNews = selectRelatedArticles(pool, news, { limit: 4 });
    if (moreNews.length < 4) {
      const latest = withoutDrafts(await getNewsList({ limit: 8 }));
      moreNews = selectRelatedArticles([...pool, ...latest], news, { limit: 4 });
    }
  } catch {
    moreNews = [];
  }

  const canonicalUrl = `${SITE_URL}/news/${encodeURIComponent(news.slug)}`;
  const tags = articleTags(news);
  const keyPoints = extractKeyPoints(news);
  const heroSrc = displayImageUrl(news.image);
  const heroMeta = heroSrc ? await probeRemoteImage(heroSrc) : null;
  const heroSize =
    heroMeta?.width > 0 && heroMeta?.height > 0
      ? { width: heroMeta.width, height: heroMeta.height }
      : null;
  const articleJsonLd = buildArticleStructuredData(news, {
    canonicalUrl,
    imageUrl: toAbsoluteHttps(news.image),
    siteUrl: SITE_URL,
    siteName: SITE_NAME,
    logoUrl: LOGO_URL,
    authorName: author.name,
    authorUrl: `${SITE_URL}${author.path}`,
  });

  return (
    <PageShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(articleJsonLd) }}
      />
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex flex-wrap items-center gap-2 text-sm text-muted"
      >
        <Link href="/" className="transition hover:text-accent">
          Нүүр
        </Link>
        <span className="text-line">/</span>
        {category ? (
          <Link
            href={`/category/${category.slug}`}
            className="transition hover:text-accent"
          >
            {news.category}
          </Link>
        ) : (
          <span>{news.category}</span>
        )}
      </nav>

      {isScheduled(news) && (
        <p className="mb-6 break-words border border-accent/30 bg-accent-soft px-4 py-3 text-sm font-semibold text-accent-deep">
          Товлогдсон · {formatScheduleLabel(news.publishAt)} хүртэл олон нийтэд харагдахгүй
        </p>
      )}

      <article className="article-copy min-w-0 max-w-full animate-fade-up">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
            {news.category}
          </p>
          <AdminEditLink slug={news.slug} />
        </div>

        <h1 className="mt-3 font-display text-3xl font-bold leading-[1.15] tracking-tight text-ink sm:text-4xl md:text-[2.75rem]">
          {news.title}
        </h1>

        <AuthorMeta news={news} />
        <ShareBar url={articlePageUrl(news.slug, SITE_URL)} />
        {!isScheduled(news) && <RecordArticleView slug={news.slug} />}

        {news.image && (
          <div className="relative mt-7 overflow-hidden bg-paper">
            <ContentImage
              src={news.image}
              alt={news.title}
              width={heroSize?.width}
              height={heroSize?.height}
              className="mx-auto block h-auto w-full max-w-full bg-paper object-contain animate-image-reveal sm:max-h-[42rem]"
            />
          </div>
        )}

        {news.summary && (
          <p className="news-lead mt-8 border-l-4 border-accent pl-4 text-[1.05rem] leading-8 text-ink-soft sm:text-lg sm:leading-8">
            {news.summary}
          </p>
        )}

        <KeyPoints points={keyPoints} />
        <ArticleBody content={news.content} />
        <ArticleTags tags={tags} />
        <NewsletterSignup className="mt-10" />
      </article>

      <CommentSection slug={news.slug} />

      <AdSlot ad={ads.midContent} size="banner" className="my-10" />

      {moreNews.length > 0 && (
        <section>
          <h2 className="section-title mb-5 text-xl sm:text-2xl">Холбоотой мэдээ</h2>
          <div className="flex flex-col gap-5">
            {moreNews.map((item) => (
              <NewsCard key={item.slug} news={item} />
            ))}
          </div>
        </section>
      )}
    </PageShell>
  );
}
