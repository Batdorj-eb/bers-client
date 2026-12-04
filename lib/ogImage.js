/** Bytes read on the first attempt. JPEG size usually sits in the header. */
const INITIAL_PROBE_BYTES = 64 * 1024;
/** Stop if a JPEG APP segment pushes the size marker past this. */
const MAX_PROBE_BYTES = 1024 * 1024;
const PROBE_TIMEOUT_MS = 4000;

const probeCache = new Map();

/**
 * Absolute https URL for a social image.
 * Rewrites the apex host (`bers.mn`) to the canonical `www` host in `siteUrl`.
 */
export function absoluteSocialImageUrl(url, siteUrl, fallback) {
  if (typeof url !== "string") return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;

  let absolute = trimmed;
  if (absolute.startsWith("//")) {
    absolute = `https:${absolute}`;
  } else if (/^http:\/\//i.test(absolute)) {
    absolute = `https://${absolute.slice(absolute.indexOf("://") + 3)}`;
  } else if (/^https:\/\//i.test(absolute)) {
    // already absolute
  } else if (absolute.startsWith("/")) {
    absolute = `${siteUrl}${absolute}`;
  } else {
    absolute = `${siteUrl}/${absolute}`;
  }

  return preferCanonicalImageHost(absolute, siteUrl);
}

export function preferCanonicalImageHost(absolute, siteUrl) {
  let imageUrl;
  let site;
  try {
    imageUrl = new URL(absolute);
    site = new URL(siteUrl);
  } catch {
    return absolute;
  }

  const apex = site.hostname.replace(/^www\./, "");
  if (imageUrl.hostname === apex || imageUrl.hostname === site.hostname) {
    imageUrl.protocol = "https:";
    imageUrl.hostname = site.hostname;
  }
  return imageUrl.toString();
}

export function mimeFromExtension(url) {
  let pathname = "";
  try {
    pathname = new URL(url).pathname;
  } catch {
    pathname = String(url || "").split("?")[0];
  }
  const path = pathname.toLowerCase();
  if (path.endsWith(".jpg") || path.endsWith(".jpeg")) return "image/jpeg";
  if (path.endsWith(".png")) return "image/png";
  if (path.endsWith(".webp")) return "image/webp";
  if (path.endsWith(".gif")) return "image/gif";
  return undefined;
}

function mimeFromHeader(header) {
  if (!header) return undefined;
  const mime = header.split(";")[0].trim().toLowerCase();
  return mime.startsWith("image/") ? mime : undefined;
}

/**
 * Read pixel size from the start of a JPEG, PNG, GIF, or WebP file.
 * Returns `{ incomplete: true }` when the buffer is a recognized image
 * whose size marker has not arrived yet.
 */
export function readImageMeta(buffer) {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  return (
    readJpegSize(buf) ||
    readPngSize(buf) ||
    readGifSize(buf) ||
    readWebpSize(buf) ||
    null
  );
}

function readJpegSize(buf) {
  if (buf.length < 3 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) return null;
    while (i < buf.length && buf[i] === 0xff) i += 1;
    if (i >= buf.length) return { incomplete: true, type: "image/jpeg" };
    const marker = buf[i];
    i += 1;
    if (marker === 0xd9) return null;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (i + 1 >= buf.length) return { incomplete: true, type: "image/jpeg" };
    const segmentLength = buf.readUInt16BE(i);
    if (segmentLength < 2) return null;
    const isStartOfFrame =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isStartOfFrame) {
      if (i + 7 > buf.length) return { incomplete: true, type: "image/jpeg" };
      const height = buf.readUInt16BE(i + 3);
      const width = buf.readUInt16BE(i + 5);
      if (!width || !height) return null;
      return { width, height, type: "image/jpeg" };
    }
    if (i + segmentLength > buf.length) {
      return { incomplete: true, type: "image/jpeg" };
    }
    i += segmentLength;
  }
  return { incomplete: true, type: "image/jpeg" };
}

function readPngSize(buf) {
  if (buf.length < 8) return null;
  if (
    buf[0] !== 0x89 ||
    buf[1] !== 0x50 ||
    buf[2] !== 0x4e ||
    buf[3] !== 0x47 ||
    buf[4] !== 0x0d ||
    buf[5] !== 0x0a ||
    buf[6] !== 0x1a ||
    buf[7] !== 0x0a
  ) {
    return null;
  }
  if (buf.length < 24) return { incomplete: true, type: "image/png" };
  if (buf.toString("ascii", 12, 16) !== "IHDR") return null;
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (!width || !height) return null;
  return { width, height, type: "image/png" };
}

function readGifSize(buf) {
  if (buf.length < 6) return null;
  const header = buf.toString("ascii", 0, 6);
  if (header !== "GIF87a" && header !== "GIF89a") return null;
  if (buf.length < 10) return { incomplete: true, type: "image/gif" };
  const width = buf.readUInt16LE(6);
  const height = buf.readUInt16LE(8);
  if (!width || !height) return null;
  return { width, height, type: "image/gif" };
}

function readWebpSize(buf) {
  if (buf.length < 12 || buf.toString("ascii", 0, 4) !== "RIFF") return null;
  if (buf.toString("ascii", 8, 12) !== "WEBP") return null;
  if (buf.length < 16) return { incomplete: true, type: "image/webp" };
  const chunk = buf.toString("ascii", 12, 16);
  if (chunk === "VP8X") {
    if (buf.length < 30) return { incomplete: true, type: "image/webp" };
    const width = buf.readUIntLE(24, 3) + 1;
    const height = buf.readUIntLE(27, 3) + 1;
    if (!width || !height) return null;
    return { width, height, type: "image/webp" };
  }
  if (chunk === "VP8 ") {
    if (buf.length < 30) return { incomplete: true, type: "image/webp" };
    if (buf[23] !== 0x9d || buf[24] !== 0x01 || buf[25] !== 0x2a) return null;
    const width = buf.readUInt16LE(26) & 0x3fff;
    const height = buf.readUInt16LE(28) & 0x3fff;
    if (!width || !height) return null;
    return { width, height, type: "image/webp" };
  }
  if (chunk === "VP8L") {
    if (buf.length < 25) return { incomplete: true, type: "image/webp" };
    if (buf[20] !== 0x2f) return null;
    const bits = buf.readUInt32LE(21);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    if (!width || !height) return null;
    return { width, height, type: "image/webp" };
  }
  return null;
}

function totalLength(response, received) {
  const range = response.headers.get("content-range");
  const match = range && range.match(/\/(\d+)\s*$/);
  if (match) return Number(match[1]);
  if (response.status === 200) return received;
  return null;
}

async function fetchImagePrefix(url, endInclusive, fetchImpl) {
  const response = await fetchImpl(url, {
    headers: { Range: `bytes=0-${endInclusive}` },
    redirect: "follow",
    signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response || (response.status !== 206 && !response.ok)) return null;
  const buf = Buffer.from(await response.arrayBuffer());
  return {
    buf,
    type: mimeFromHeader(response.headers.get("content-type")),
    total: totalLength(response, buf.length),
  };
}

/**
 * Read width, height, and MIME type from an image URL.
 * Uses a ranged GET so article metadata does not download the whole file.
 * Pass `fetchImpl` in tests; the default fetch caches successful probes.
 */
export async function probeRemoteImage(url, fetchImpl) {
  const useCache = !fetchImpl;
  const fetchFn = fetchImpl || fetch;
  if (useCache && probeCache.has(url)) return probeCache.get(url);

  let end = INITIAL_PROBE_BYTES - 1;
  let headerType;
  for (let attempt = 0; attempt < 3 && end < MAX_PROBE_BYTES; attempt += 1) {
    let prefix;
    try {
      prefix = await fetchImagePrefix(url, end, fetchFn);
    } catch {
      return null;
    }
    if (!prefix) return null;
    headerType = prefix.type || headerType;
    const meta = readImageMeta(prefix.buf);
    if (meta?.width && meta?.height) {
      const result = {
        width: meta.width,
        height: meta.height,
        type: meta.type || headerType,
      };
      if (useCache) probeCache.set(url, result);
      return result;
    }
    const reachedEnd =
      prefix.total != null && prefix.buf.length >= prefix.total;
    const unrecognized = !meta?.incomplete;
    if (reachedEnd || unrecognized) break;
    const desired = Math.min(
      prefix.total != null
        ? prefix.total
        : prefix.buf.length + INITIAL_PROBE_BYTES,
      MAX_PROBE_BYTES
    );
    if (desired <= prefix.buf.length) break;
    end = desired - 1;
  }

  if (!headerType) return null;
  const result = { type: headerType };
  if (useCache) probeCache.set(url, result);
  return result;
}
