"use client";

import { useEffect, useRef, useState } from "react";
import { author } from "@/lib/author";
import { displayImageUrl } from "@/lib/site";

const SIZE = {
  sm: "h-[18px] w-[18px] text-[7px]",
  md: "h-12 w-12 text-xs",
  lg: "h-28 w-28 text-2xl sm:h-36 sm:w-36 sm:text-3xl",
};

const PIXEL = { sm: 18, md: 48, lg: 144 };

export function authorInitials(name) {
  const base = String(name || "")
    .split("(")[0]
    .trim();
  const parts = base.split(/[\s.·]+/).filter(Boolean);
  const letters = parts
    .slice(0, 2)
    .map((part) => Array.from(part)[0] || "")
    .join("");
  return letters.toLocaleUpperCase("mn");
}

function NeutralMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" aria-hidden="true">
      <circle cx="12" cy="9" r="3.25" fill="currentColor" />
      <path
        d="M5.2 19.4c1.3-3.1 3.6-4.6 6.8-4.6s5.5 1.5 6.8 4.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function AuthorAvatar({ size = "sm", alt = "", className = "" }) {
  const imgRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const src = displayImageUrl(author.avatar);
  const showImage = Boolean(src) && !failed;
  const letters = authorInitials(author.name);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, [src]);

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-paper-deep font-semibold uppercase leading-none text-ink ${SIZE[size] || SIZE.sm} ${className}`}
      aria-hidden={alt ? undefined : true}
      role={!showImage && alt ? "img" : undefined}
      aria-label={!showImage && alt ? alt : undefined}
    >
      {letters ? <span aria-hidden="true">{letters}</span> : <NeutralMark />}
      {showImage ? (
        // Same-origin images are preloaded by React. iOS Safari paints that
        // preload as a broken image. fetchPriority="low" skips the preload.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          width={PIXEL[size] || PIXEL.sm}
          height={PIXEL[size] || PIXEL.sm}
          fetchPriority="low"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : null}
    </span>
  );
}
