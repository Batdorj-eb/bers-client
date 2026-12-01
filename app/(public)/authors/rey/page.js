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
  sameAs: [author.facebook, author.instagram],
};

function SocialLink({ href, label, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink transition hover:border-accent hover:text-accent"
    >
      {children}
    </a>
  );
}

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
        <div className="mt-4 flex items-center gap-2">
          <SocialLink href={author.facebook} label="Фейсбүүк">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-current">
              <path d="M14.5 8.5V6.8c0-.7.5-1 1.2-1H17V3h-2.1C12.2 3 11 4.4 11 6.6v1.9H9v2.8h2V21h3.5v-9.7h2.3l.4-2.8h-2.7z" />
            </svg>
          </SocialLink>
          <SocialLink href={author.instagram} label="Инстаграм">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-current">
              <path d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm10 1.8H7A2.2 2.2 0 0 0 4.8 7v10A2.2 2.2 0 0 0 7 19.2h10a2.2 2.2 0 0 0 2.2-2.2V7A2.2 2.2 0 0 0 17 4.8zM12 8.2A3.8 3.8 0 1 1 8.2 12 3.8 3.8 0 0 1 12 8.2zm0 1.6A2.2 2.2 0 1 0 14.2 12 2.2 2.2 0 0 0 12 9.8zm4.35-2.95a.9.9 0 1 1-.9.9.9.9 0 0 1 .9-.9z" />
            </svg>
          </SocialLink>
        </div>
        <p className="mt-5 text-[1.05rem] leading-8 text-ink-soft sm:text-lg">
          {author.bio}
        </p>
      </article>
    </PageShell>
  );
}
