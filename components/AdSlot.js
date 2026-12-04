import Link from "next/link";

const SIZE_CONFIG = {
  banner: {
    // Leaderboard. The image keeps its own ratio so a short phone
    // column cannot crop the left and right edges.
    media: "w-full max-w-full",
    placeholder: "relative w-full aspect-[728/90] min-h-24 sm:min-h-[90px]",
  },
  rectangle: {
    // 300×250
    media: "mx-auto w-full max-w-[300px]",
    placeholder: "relative mx-auto w-full max-w-[300px] aspect-[300/250]",
  },
  skyscraper: {
    // 300×600
    media: "mx-auto w-full max-w-[300px]",
    placeholder: "relative mx-auto w-full max-w-[300px] aspect-[300/600]",
  },
};

function EmptyAdSlot({ ad, config }) {
  return (
    <aside
      aria-label="Зар"
      className={`ad-slot overflow-hidden border border-dashed border-line bg-paper ${config.placeholder}`}
    >
      <Link
        href="/advertise"
        aria-label="Зар сурталчилгаа байршуулах"
        className="absolute inset-0 flex h-full w-full items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span className="flex h-full w-full flex-col items-center justify-center gap-1 bg-surface/70 px-3 py-2 text-center">
          <span className="text-[10px] font-semibold tracking-[0.14em] text-muted uppercase">
            Зар
          </span>
          {ad?.size ? (
            <span className="text-[10px] text-muted/70">{ad.size}</span>
          ) : null}
        </span>
      </Link>
    </aside>
  );
}

export default function AdSlot({ ad, size = "banner", className = "" }) {
  const config = SIZE_CONFIG[size] || SIZE_CONFIG.banner;
  const filled = Boolean(ad && ad.isActive !== false && ad.image);

  if (!filled) {
    if (ad && ad.isActive === false) return null;
    return (
      <div className={`ad-slot-wrap w-full min-w-0 max-w-full ${className}`}>
        <EmptyAdSlot ad={ad} config={config} />
      </div>
    );
  }

  const label = ad.label || "Зар";
  const external = Boolean(ad.href && ad.href !== "#");

  return (
    <div className={`ad-slot-wrap w-full min-w-0 max-w-full ${className}`}>
      <aside
        aria-label={label}
        className={`ad-slot overflow-hidden border border-line bg-paper ${config.media}`}
      >
        <a
          href={ad.href || "#"}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
          className="block w-full max-w-full"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ad.image}
            alt={ad.title || label}
            className="block h-auto w-full max-w-full object-contain"
          />
        </a>
      </aside>
    </div>
  );
}
