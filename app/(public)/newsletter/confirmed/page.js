import PageShell from "@/components/PageShell";
import { NEWSLETTER_COPY } from "@/lib/newsletterCopy";

export const metadata = {
  title: "Бүртгэл амжилттай | BERS.mn",
  description: NEWSLETTER_COPY.confirmed,
  robots: { index: false, follow: false },
};

export default function NewsletterConfirmedPage() {
  return (
    <PageShell>
      <article className="min-w-0 border border-line bg-surface/80 px-5 py-10 sm:px-8 sm:py-12">
        <h1 className="max-w-2xl font-display text-2xl font-bold leading-snug tracking-tight text-ink sm:text-3xl">
          {NEWSLETTER_COPY.confirmed}
        </h1>
      </article>
    </PageShell>
  );
}
