// Generates PWA icons from an inline SVG. Run: node scripts/make-icons.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const svg = (pad) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${pad ? 0 : 112}" fill="#e11d48"/>
  <g transform="translate(256 262) scale(${pad ? 0.62 : 0.8}) translate(-256 -262)">
    <path d="M136 236 256 140l120 96v148a20 20 0 0 1-20 20h-72v-88h-56v88h-72a20 20 0 0 1-20-20z" fill="#fff"/>
  </g>
</svg>`);

mkdirSync("public/icons", { recursive: true });
await sharp(svg(false)).resize(192).png().toFile("public/icons/icon-192.png");
await sharp(svg(false)).resize(512).png().toFile("public/icons/icon-512.png");
await sharp(svg(true)).resize(512).png().toFile("public/icons/icon-maskable-512.png");
await sharp(svg(true)).resize(180).png().toFile("public/icons/apple-touch-icon.png");
console.log("icons written");
