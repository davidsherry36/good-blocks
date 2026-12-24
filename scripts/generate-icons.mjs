import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const svg = await readFile("public/favicon.svg");

async function png(size, file) {
  await sharp(svg).resize(size, size).png().toFile(file);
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
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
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
await png(32, "public/favicon-32x32.png");
await png(180, "public/apple-touch-icon.png");
await png(180, "app/apple-icon.png");
await png(192, "public/icons/icon-192.png");
await png(512, "public/icons/icon-512.png");
await sharp(svg)
  .resize(360, 360)
  .extend({ top: 76, bottom: 76, left: 76, right: 76, background: "#2C3330" })
  .png()
  .toFile("public/icons/icon-512-maskable.png");
await png(64, "app/icon.png");

const ico16 = await sharp(svg).resize(16, 16).png().toBuffer();
const ico32 = await sharp(svg).resize(32, 32).png().toBuffer();
const ico = icoFromPngs([
  { size: 16, buffer: ico16 },
  { size: 32, buffer: ico32 },
]);
await writeFile("public/favicon.ico", ico);
await writeFile("app/favicon.ico", ico);
console.log("icons written");
