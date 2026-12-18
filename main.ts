// Sofa Fluff Denial — entry program.
//
// Writes the entry picture (entry.png, shipped in this repo) to
// $MAKEFUN_OUTPUT_DIR/entry.png (default /output/entry.png), after checking
// it fits the gate: a whole PNG, at most 1 MiB, exactly 1024x1024.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576; // 1 MiB gate limit
const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "entry.png");
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const dest = join(outDir, "entry.png");

// Read once and validate the exact bytes we ship, so the checks below can
// never pass on a different file than the one written out.
const png = readFileSync(source);
if (png.length === 0 || png.length > MAX_BYTES) {
  throw new Error(
    `entry.png is ${png.length} bytes; gate allows 1..${MAX_BYTES}`,
  );
}

// PNG signature + IHDR width/height (big-endian uint32 at bytes 16 and 20).
const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
if (!signature.every((byte, i) => png[i] === byte)) {
  throw new Error("entry.png is not a PNG file");
}
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
if (width !== 1024 || height !== 1024) {
  throw new Error(`entry.png is ${width}x${height}; gate requires 1024x1024`);
}

// A whole PNG ends with the 12-byte IEND chunk; anything else is truncated,
// which the gate refuses even when the header looks right.
const iend = [0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82];
const tail = png.subarray(png.length - iend.length);
if (!iend.every((byte, i) => tail[i] === byte)) {
  throw new Error("entry.png is truncated (missing IEND chunk)");
}

mkdirSync(outDir, { recursive: true });
writeFileSync(dest, png);
console.log(`wrote ${dest} (${png.length} bytes, ${width}x${height})`);
