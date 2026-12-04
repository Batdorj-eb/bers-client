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

export default function AdSlot({ ad, size = "banner", className = "" }) {
  if (!ad || ad.isActive === false) return null;

  const config = SIZE_CONFIG[size] || SIZE_CONFIG.banner;
  const label = ad.label || "Зар";
  const external = Boolean(ad.href && ad.href !== "#");

  return (
    <div className={`ad-slot-wrap w-full min-w-0 max-w-full ${className}`}>
      <aside
        aria-label={label}
        className={`ad-slot overflow-hidden border border-line bg-paper ${
          ad.image ? config.media : config.placeholder
        }`}
      >
        <a
          href={ad.href || "#"}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
          className={
            ad.image
              ? "block w-full max-w-full"
              : "absolute inset-0 flex h-full w-full items-center justify-center"
          }
        >
          {ad.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={ad.image}
              alt={ad.title || label}
              className="block h-auto w-full max-w-full object-contain"
            />
          ) : (
            <span className="flex h-full w-full flex-col items-center justify-center gap-1 border border-dashed border-transparent bg-surface/70 px-4 py-3 text-center transition hover:bg-paper-deep/50">
              <span className="text-[10px] font-semibold tracking-[0.14em] text-muted uppercase">
                {ad.label}
              </span>
              <span className="font-display text-sm font-bold text-ink-soft sm:text-base">
                {ad.title}
              </span>
              <span className="text-xs text-muted">{ad.subtitle}</span>
              <span className="text-[10px] text-muted/70">{ad.size}</span>
            </span>
          )}
        </a>
      </aside>
    </div>
  );
}
