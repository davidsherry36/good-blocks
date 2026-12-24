import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const src = "assets/good-blocks-app-icon.jpg";

async function pngBuffer(size) {
  return sharp(src)
    .resize(size, size, { fit: "cover", kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .png({ compressionLevel: 9 })
    .toBuffer();
}

async function png(size, file) {
  await sharp(await pngBuffer(size)).toFile(file);
}

function icoFromPngs(pngs) {
  const count = pngs.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);
  const entries = [];
  let offset = 6 + count * 16;
  for (const png of pngs) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(png.size === 256 ? 0 : png.size, 0);
    entry.writeUInt8(png.size === 256 ? 0 : png.size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.buffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += png.buffer.length;
  }
  return Buffer.concat([header, ...entries, ...pngs.map((png) => png.buffer)]);
}

await mkdir("public/icons", { recursive: true });
await png(180, "public/apple-touch-icon.png");
await png(180, "public/apple-touch-icon-precomposed.png");
await png(180, "app/apple-icon.png");
await png(192, "public/icons/icon-192.png");
await png(192, "public/icon-192.png");
await png(192, "app/icon.png");
await png(512, "public/icons/icon-512.png");
await png(512, "public/icon-512.png");
await png(32, "public/favicon-32x32.png");
await png(32, "public/favicon.png");
await png(64, "public/icons/app-icon-64.png");

const maskBg = await sharp(src).resize(512, 512, { fit: "cover" }).blur(18).ensureAlpha().toBuffer();
const maskFg = await pngBuffer(400);
await sharp(maskBg)
  .composite([{ input: maskFg, left: 56, top: 56 }])
  .ensureAlpha()
  .png({ compressionLevel: 9 })
  .toFile("public/icons/icon-512-maskable.png");

const ico = icoFromPngs([
  { size: 16, buffer: await pngBuffer(16) },
  { size: 32, buffer: await pngBuffer(32) },
]);
await writeFile("public/favicon.ico", ico);
await writeFile("app/favicon.ico", ico);
const apple180 = await pngBuffer(180);
const fav32 = await pngBuffer(32);
await writeFile(
  "lib/inline-icons.ts",
  `// Generated from assets/good-blocks-app-icon.jpg. Do not edit by hand.
export const APPLE_TOUCH_ICON_DATA_URI = "data:image/png;base64,${apple180.toString("base64")}";
export const FAVICON_32_DATA_URI = "data:image/png;base64,${fav32.toString("base64")}";
`,
);
console.log("icons written");
