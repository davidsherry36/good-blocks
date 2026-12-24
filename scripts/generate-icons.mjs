import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const mark = (pad) => `
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#8CC63F"/>
  <g transform="translate(${pad} ${pad}) scale(${(512 - pad * 2) / 512})">
    <rect x="128" y="128" width="256" height="256" rx="58" fill="none" stroke="#ffffff" stroke-width="28"/>
    <path d="M186 262 l52 52 96-112" fill="none" stroke="#ffffff" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`;

async function png(svg, size, file) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(file);
}

await mkdir("public/icons", { recursive: true });
await png(mark(0), 192, "public/icons/icon-192.png");
await png(mark(0), 512, "public/icons/icon-512.png");
await png(mark(56), 512, "public/icons/icon-512-maskable.png");
await png(mark(0), 180, "public/apple-touch-icon.png");
await png(mark(0), 180, "app/apple-icon.png");
await png(mark(0), 64, "app/icon.png");
await png(mark(0), 32, "app/favicon.ico");
console.log("icons written");
