import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  absoluteSocialImageUrl,
  probeRemoteImage,
  readImageMeta,
} from "./ogImage.js";
import { displayImageUrl } from "./site.js";

const SITE = "https://www.bers.mn";
const FALLBACK = `${SITE}/og-default.png`;

function jpeg(width, height) {
  const buf = Buffer.alloc(20);
  buf[0] = 0xff;
  buf[1] = 0xd8;
  buf[2] = 0xff;
  buf[3] = 0xc0;
  buf.writeUInt16BE(11, 4);
  buf[6] = 8;
  buf.writeUInt16BE(height, 7);
  buf.writeUInt16BE(width, 9);
  return buf;
}

test("rewrites apex and http image URLs onto the canonical host", () => {
  assert.equal(
    absoluteSocialImageUrl(
      "http://bers.mn/uploads/1796264481940-z4r4zn.jpg",
      SITE,
      FALLBACK
    ),
    "https://www.bers.mn/uploads/1796264481940-z4r4zn.jpg"
  );
  assert.equal(
    absoluteSocialImageUrl(
      "https://www.bers.mn/uploads/photo.webp",
      SITE,
      FALLBACK
    ),
    "https://www.bers.mn/uploads/photo.webp"
  );
  assert.equal(
    absoluteSocialImageUrl("/uploads/photo.png", SITE, FALLBACK),
    "https://www.bers.mn/uploads/photo.png"
  );
  assert.equal(
    absoluteSocialImageUrl("https://cdn.example.com/a.jpg", SITE, FALLBACK),
    "https://cdn.example.com/a.jpg"
  );
  assert.equal(
    absoluteSocialImageUrl(
      "http://www.bers.mn/uploads/ad.png",
      SITE,
      FALLBACK
    ),
    "https://www.bers.mn/uploads/ad.png"
  );
  assert.equal(
    absoluteSocialImageUrl("//bers.mn/uploads/cover.jpg", SITE, FALLBACK),
    "https://www.bers.mn/uploads/cover.jpg"
  );
  assert.equal(absoluteSocialImageUrl("", SITE, FALLBACK), FALLBACK);
  assert.equal(absoluteSocialImageUrl(null, SITE, FALLBACK), FALLBACK);
});

test("display urls stay empty when the API image is missing", () => {
  assert.equal(
    displayImageUrl("http://bers.mn/uploads/1796264481940-z4r4zn.jpg"),
    "https://www.bers.mn/uploads/1796264481940-z4r4zn.jpg"
  );
  assert.equal(
    displayImageUrl("http://www.bers.mn/uploads/ad.png"),
    "https://www.bers.mn/uploads/ad.png"
  );
  assert.equal(
    displayImageUrl("/uploads/photo.png"),
    "https://www.bers.mn/uploads/photo.png"
  );
  assert.equal(displayImageUrl("/authors/rey.jpg"), "https://www.bers.mn/authors/rey.jpg");
  assert.equal(displayImageUrl(""), "");
  assert.equal(displayImageUrl("   "), "");
  assert.equal(displayImageUrl(null), "");
});

test("reads JPEG, PNG, GIF, and WebP sizes", () => {
  assert.deepEqual(readImageMeta(jpeg(1600, 1067)), {
    width: 1600,
    height: 1067,
    type: "image/jpeg",
  });

  const png = readFileSync(new URL("../public/og-default.png", import.meta.url));
  assert.deepEqual(readImageMeta(png), {
    width: 1200,
    height: 630,
    type: "image/png",
  });

  const gif = Buffer.alloc(10);
  gif.write("GIF89a");
  gif.writeUInt16LE(640, 6);
  gif.writeUInt16LE(480, 8);
  assert.deepEqual(readImageMeta(gif), {
    width: 640,
    height: 480,
    type: "image/gif",
  });

  const webp = Buffer.alloc(30);
  webp.write("RIFF");
  webp.write("WEBP", 8);
  webp.write("VP8X", 12);
  webp.writeUIntLE(1600 - 1, 24, 3);
  webp.writeUIntLE(1067 - 1, 27, 3);
  assert.deepEqual(readImageMeta(webp), {
    width: 1600,
    height: 1067,
    type: "image/webp",
  });

  const lossless = Buffer.alloc(25);
  lossless.write("RIFF");
  lossless.write("WEBP", 8);
  lossless.write("VP8L", 12);
  lossless[20] = 0x2f;
  const width = 320;
  const height = 240;
  lossless.writeUInt32LE((width - 1) | ((height - 1) << 14), 21);
  assert.deepEqual(readImageMeta(lossless), {
    width,
    height,
    type: "image/webp",
  });
});

test("asks for a larger range when the JPEG size marker is not in the first chunk", async () => {
  const full = jpeg(800, 600);
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push(init.headers.Range);
    const partial = calls.length === 1;
    const body = partial ? full.subarray(0, 4) : full;
    return {
      status: 206,
      ok: false,
      headers: new Headers({
        "content-type": "image/jpeg",
        "content-range": `bytes 0-${body.length - 1}/${full.length}`,
      }),
      arrayBuffer: async () =>
        body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength),
    };
  };

  const meta = await probeRemoteImage("https://www.bers.mn/uploads/a.jpg", fetchImpl);
  assert.deepEqual(meta, { width: 800, height: 600, type: "image/jpeg" });
  assert.equal(calls.length, 2);
  assert.equal(calls[0], "bytes=0-65535");
});
