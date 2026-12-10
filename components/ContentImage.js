import { displayImageUrl } from "@/lib/site";

/**
 * Renders an API image on https://www.bers.mn.
 * Stored values like http://bers.mn/uploads/... are rewritten first:
 * that host does not serve the file, and iOS blocks it as mixed content.
 *
 * React preloads same-origin <img> tags. iOS Safari paints that preload
 * as a broken image. fetchPriority="low" skips the preload.
 */
export default function ContentImage({ src, alt = "", ...props }) {
  const href = displayImageUrl(src);
  if (!href) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt={alt}
      decoding="async"
      {...props}
      src={href}
      fetchPriority="low"
    />
  );
}
