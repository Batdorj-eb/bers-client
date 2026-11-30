import Link from "next/link";
import { categories } from "@/lib/newsData";

export const FOOTER_ABOUT =
  "Bers.mn бол АНУ-д амьдарч буй Монголчуудад зориулсан цорын ганц мэдээллийн цахим хэвлэл юм. Бид цагаачлал, виз, хууль, мужуудын шийдвэр, бизнес, даатгал болон монгол, дэлхийн мэдээг баталгаат эх сурвалжуудаас шуурхай, ойлгомжтой, үнэн зөвөөр өдөр бүр хүргэдэг.";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-4 border-t border-line/80 bg-ink text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0">
          <Link href="/" className="inline-block" aria-label="BERS.mn">
            <span className="font-display text-3xl font-bold tracking-tight">
              BERS<span className="text-accent">.mn</span>
            </span>
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/60">
            АНУ дахь Монголчуудад зориулсан мэдээллийн эх сурвалж.
          </p>
        </div>

        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold tracking-tight text-white">
            Бидний тухай
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/70">{FOOTER_ABOUT}</p>
          <ul className="mt-4 flex flex-col gap-2 text-sm text-white/75">
            <li>
              <span className="text-white/45">Имэйл: </span>
              <a
                href="mailto:bersmn@gmail.com"
                className="break-all font-semibold text-white transition hover:text-accent"
              >
                bersmn@gmail.com
              </a>
            </li>
            <li>
              <span className="text-white/45">Утас: </span>
              <a
                href="tel:+17202572799"
                className="font-semibold text-white transition hover:text-accent"
              >
                +1 (720) 257-2799
              </a>
            </li>
            <li>
              <span className="text-white/45">Байршил: </span>
              Denver, CO, USA
            </li>
            <li>
              <span className="text-white/45">Facebook: </span>
              <a
                href="https://www.facebook.com/bers.mn"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-white transition hover:text-accent"
              >
                bers.mn
              </a>
            </li>
          </ul>
        </div>

        <div className="min-w-0">
          <h3 className="mb-4 text-xs font-semibold tracking-[0.16em] text-white/45 uppercase">
            Ангилал
          </h3>
          <ul className="flex flex-col gap-2 text-sm text-white/75">
            {categories.map((cat) => (
              <li key={cat.slug}>
                <Link
                  href={`/category/${cat.slug}`}
                  className="transition hover:text-white"
                >
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0">
          <h3 className="mb-4 text-xs font-semibold tracking-[0.16em] text-white/45 uppercase">
            Зар байршуулах
          </h3>
          <p className="text-sm leading-relaxed text-white/65">
            Баннер, sidebar, агуулгын дунд зар байршуулах боломжтой.
          </p>
          <a
            href="mailto:ads@bers.mn"
            className="mt-4 inline-block break-all text-sm font-semibold text-white transition hover:text-accent"
          >
            ads@bers.mn
          </a>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-sm text-white/40">
        © {year} BERS.mn. Бүх эрх хуулиар хамгаалагдсан.
      </div>
    </footer>
  );
}
