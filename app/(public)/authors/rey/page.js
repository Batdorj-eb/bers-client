import PageShell from "@/components/PageShell";
import { author } from "@/lib/author";
import { SITE_URL } from "@/lib/site";

export const metadata = {
  title: `${author.name} | BERS.mn`,
  description: author.bio,
  alternates: { canonical: `${SITE_URL}${author.path}` },
  openGraph: {
    title: author.name,
    description: author.bio,
    url: `${SITE_URL}${author.path}`,
    type: "profile",
    images: [{ url: `${SITE_URL}${author.avatar}` }],
  },
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: author.name,
  url: `${SITE_URL}${author.path}`,
  image: `${SITE_URL}${author.avatar}`,
  description: author.bio,
  jobTitle: "Үүсгэн байгуулагч",
  worksFor: {
    "@type": "Organization",
    name: "BERS.mn",
    url: SITE_URL,
  },
  address: {
    "@type": "PostalAddress",
    addressLocality: "Denver",
    addressRegion: "CO",
    addressCountry: "US",
  },
};

export default function ReyAuthorPage() {
  return (
    <PageShell showTopAd={false}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />
      <article className="min-w-0 max-w-2xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={author.avatar}
          alt={author.name}
          width={144}
          height={144}
          className="h-28 w-28 rounded-full object-cover sm:h-36 sm:w-36"
        />
        <span className="mt-5 block h-1 w-8 rounded-full bg-accent" aria-hidden />
        <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">
          {author.name}
        </h1>
        <p className="mt-5 text-[1.05rem] leading-8 text-ink-soft sm:text-lg">
          {author.bio}
        </p>
      </article>
    </PageShell>
  );
}
