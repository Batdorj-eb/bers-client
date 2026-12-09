import Link from "next/link";
import FacebookIcon from "@/components/FacebookIcon";
import Nav from "@/components/Nav";
import { FACEBOOK_PAGE_URL } from "@/lib/site";

export default function Header() {
  const today = new Date().toLocaleDateString("mn-MN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  return (
    <header className="relative border-b border-line/80 bg-surface/80 backdrop-blur-md">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent" />

      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2 text-[11px] tracking-wide text-muted sm:text-xs">
        <span className="animate-fade-in">{today}</span>
        <a
          href="https://bers.mn"
          target="_blank"
          rel="noopener noreferrer"
          className="transition hover:text-accent"
        >
          bers.mn
        </a>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-5 pt-2 sm:pb-6 sm:pt-3">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="group inline-block min-w-0 animate-fade-up whitespace-nowrap font-display text-[2.35rem] font-bold leading-none tracking-tight text-ink transition duration-300 group-hover:opacity-90 sm:text-[3.15rem] md:text-[3.5rem]"
            aria-label="BERS.mn нүүр хуудас"
          >
            BERS<span className="text-accent">.mn</span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/advertise"
              title="Зар сурталчилгаа байршуулах"
              className="hidden h-11 items-center px-2 text-sm font-semibold text-ink-soft transition hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:inline-flex"
            >
              <span className="lg:hidden">Зар</span>
              <span className="hidden lg:inline">Зар сурталчилгаа байршуулах</span>
            </Link>
            <a
              href={FACEBOOK_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Бидний Facebook"
              title="Бидний Facebook"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-ink-soft transition hover:border-accent hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <FacebookIcon className="h-[18px] w-[18px]" />
            </a>
          </div>
        </div>
        <p className="mt-2 max-w-md animate-fade-up delay-1 text-sm text-muted sm:text-[15px]">
          АНУ дахь Монголчуудад зориулсан мэдээллийн эх сурвалж
        </p>
      </div>

      <Nav />
    </header>
  );
}
