// Gera public/og-image.png (1200x630) a partir do código, sem dependências:
// o PNG é artefato de build (não versionado), reproduzível em CI/Vercel com
// apenas o Node. Identidade: fundo #080d14, âmbar #f5a400, escudo do favicon.
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const W = 1200;
const H = 630;
const px = new Uint8Array(W * H * 3);

const hex = (h) => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];
const BG = hex("#080d14");
const PANEL = hex("#101a25");
const AMBER = hex("#f5a400");
const WHITE = hex("#f4f7fb");
const MUTED = hex("#9fb0c3");

function set(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}
function rect(x0, y0, x1, y1, c) {
  for (let y = Math.round(y0); y < Math.round(y1); y++)
    for (let x = Math.round(x0); x < Math.round(x1); x++) set(x, y, c);
}
function blendRect(x0, y0, x1, y1, c, a) {
  for (let y = Math.round(y0); y < Math.round(y1); y++)
    for (let x = Math.round(x0); x < Math.round(x1); x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const i = (y * W + x) * 3;
      px[i] = px[i] * (1 - a) + c[0] * a;
      px[i + 1] = px[i + 1] * (1 - a) + c[1] * a;
      px[i + 2] = px[i + 2] * (1 - a) + c[2] * a;
    }
}
function line(x0, y0, x1, y1, thick, c) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
  const r = thick / 2;
  for (let s = 0; s <= steps; s++) {
    const x = x0 + ((x1 - x0) * s) / steps;
    const y = y0 + ((y1 - y0) * s) / steps;
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++)
        if (dx * dx + dy * dy <= r * r + 0.5) set(Math.round(x + dx), Math.round(y + dy), c);
  }
}
function poly(points, c) {
  const ys = points.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    const xs = [];
    for (let i = 0; i < points.length; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[(i + 1) % points.length];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y))
        xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) rect(xs[i], y, xs[i + 1], y + 1, c);
  }
}

// Fonte vetorial simples (grade 4x6) só com os glifos usados no cartão.
const GLYPH = {
  A: [
    [
      [0, 6],
      [2, 0],
      [4, 6],
    ],
    [
      [1, 4],
      [3, 4],
    ],
  ],
  C: [
    [
      [4, 1],
      [2.5, 0],
      [1, 0.6],
      [0, 2],
      [0, 4],
      [1, 5.4],
      [2.5, 6],
      [4, 5],
    ],
  ],
  D: [
    [
      [0, 0],
      [0, 6],
    ],
    [
      [0, 0],
      [2.4, 0],
      [4, 1.8],
      [4, 4.2],
      [2.4, 6],
      [0, 6],
    ],
  ],
  E: [
    [
      [4, 0],
      [0, 0],
      [0, 6],
      [4, 6],
    ],
    [
      [0, 3],
      [3, 3],
    ],
  ],
  F: [
    [
      [4, 0],
      [0, 0],
      [0, 6],
    ],
    [
      [0, 3],
      [3, 3],
    ],
  ],
  I: [
    [
      [2, 0],
      [2, 6],
    ],
    [
      [0.8, 0],
      [3.2, 0],
    ],
    [
      [0.8, 6],
      [3.2, 6],
    ],
  ],
  L: [
    [
      [0, 0],
      [0, 6],
      [4, 6],
    ],
  ],
  M: [
    [
      [0, 6],
      [0, 0],
      [2, 3],
      [4, 0],
      [4, 6],
    ],
  ],
  O: [
    [
      [1, 0],
      [3, 0],
      [4, 1.4],
      [4, 4.6],
      [3, 6],
      [1, 6],
      [0, 4.6],
      [0, 1.4],
      [1, 0],
    ],
  ],
  P: [
    [
      [0, 6],
      [0, 0],
      [2.8, 0],
      [4, 1.2],
      [4, 2.8],
      [2.8, 4],
      [0, 4],
    ],
  ],
  R: [
    [
      [0, 6],
      [0, 0],
      [2.8, 0],
      [4, 1.2],
      [4, 2.8],
      [2.8, 4],
      [0, 4],
    ],
    [
      [2.2, 4],
      [4, 6],
    ],
  ],
  S: [
    [
      [4, 1],
      [2.6, 0],
      [1.2, 0.4],
      [0.4, 1.6],
      [1.2, 2.8],
      [3, 3.4],
      [3.8, 4.6],
      [2.8, 5.8],
      [1.2, 6],
      [0, 5],
    ],
  ],
  T: [
    [
      [0, 0],
      [4, 0],
    ],
    [
      [2, 0],
      [2, 6],
    ],
  ],
  U: [
    [
      [0, 0],
      [0, 4.4],
      [1.2, 6],
      [2.8, 6],
      [4, 4.4],
      [4, 0],
    ],
  ],
  V: [
    [
      [0, 0],
      [2, 6],
      [4, 0],
    ],
  ],
  ".": [
    [
      [2, 5.6],
      [2, 6],
    ],
  ],
  "/": [
    [
      [0.6, 6],
      [3.4, 0],
    ],
  ],
  "-": [
    [
      [0.6, 3],
      [3.4, 3],
    ],
  ],
  " ": [],
};
const ACCENT = {
  Á: ["A", "acute"],
  Ã: ["A", "tilde"],
  Ç: ["C", "cedilla"],
  É: ["E", "acute"],
  Í: ["I", "acute"],
  Õ: ["O", "tilde"],
};

function drawText(text, x, y, size, c, tracking = 0.32) {
  const unit = size / 6;
  const advance = 4 * unit + tracking * size * 0.28;
  let cx = x;
  for (const ch of text.toUpperCase()) {
    const [base, accent] = ACCENT[ch] ?? [ch, null];
    const glyph = GLYPH[base] ?? [];
    for (const stroke of glyph)
      for (let i = 0; i + 1 < stroke.length; i++)
        line(
          cx + stroke[i][0] * unit,
          y + stroke[i][1] * unit,
          cx + stroke[i + 1][0] * unit,
          y + stroke[i + 1][1] * unit,
          Math.max(2, size * 0.11),
          c,
        );
    if (accent === "acute")
      line(
        cx + 1.5 * unit,
        y - 0.35 * unit,
        cx + 2.6 * unit,
        y - 1.15 * unit,
        Math.max(2, size * 0.11),
        c,
      );
    if (accent === "tilde") {
      line(
        cx + 0.9 * unit,
        y - 0.75 * unit,
        cx + 1.9 * unit,
        y - 1.2 * unit,
        Math.max(2, size * 0.08),
        c,
      );
      line(
        cx + 1.9 * unit,
        y - 1.2 * unit,
        cx + 3.1 * unit,
        y - 0.75 * unit,
        Math.max(2, size * 0.08),
        c,
      );
    }
    if (accent === "cedilla")
      line(
        cx + 2 * unit,
        y + 6.15 * unit,
        cx + 1.6 * unit,
        y + 6.9 * unit,
        Math.max(2, size * 0.08),
        c,
      );
    cx += advance;
  }
  return cx - x - tracking * size * 0.28;
}
const textWidth = (text, size, tracking = 0.32) =>
  text.length * (4 * (size / 6) + tracking * size * 0.28) - tracking * size * 0.28;

// Fundo + textura discreta
rect(0, 0, W, H, BG);
for (let i = 0; i < 26; i++) blendRect(0, i * 26, W, i * 26 + 1, AMBER, 0.025);
blendRect(760, -140, 1320, 300, AMBER, 0.05);
rect(0, H - 14, W, H, AMBER);
rect(72, 84, 80, 546, AMBER);

// Escudo (mesma silhueta do favicon) à esquerda
const sx = 150,
  sy = 150,
  ss = 5.2;
const shield = [
  [32, 5],
  [53, 13],
  [53, 30],
  [47, 45],
  [32, 59],
  [17, 45],
  [11, 30],
  [11, 13],
].map(([x, y]) => [sx + x * ss, sy + y * ss]);
poly(shield, PANEL);
for (let i = 0; i < shield.length; i++) {
  const a = shield[i],
    b = shield[(i + 1) % shield.length];
  line(a[0], a[1], b[0], b[1], 7, AMBER);
}
// Letra F + haste (do favicon), escalada
const f = (x, y, w, h) =>
  rect(sx + x * ss, sy + y * ss, sx + (x + w) * ss, sy + (y + h) * ss, AMBER);
f(23, 20, 7, 23);
f(23, 20, 18, 6);
f(23, 30, 14, 6);

// Texto principal
const tx = 560;
drawText("PRF", tx, 168, 118, WHITE);
drawText("TÁTICO", tx, 300, 118, AMBER);
rect(tx + 2, 448, tx + 120, 456, AMBER);
drawText("PREPARAÇÃO DE PRECISÃO", tx, 478, 34, WHITE, 0.2);
drawText("PARA A PRF", tx, 524, 34, MUTED, 0.2);
drawText("PRF-TATICO.VERCEL.APP", 112, 566, 24, MUTED, 0.18);

// Codificador PNG (zlib do Node + CRC32)
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8;
ihdr[9] = 2; // 8 bits, RGB
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
}
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

const out = resolve(dirname(fileURLToPath(import.meta.url)), "..", "public", "og-image.png");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, png);
console.log(`og-image.png gerado: ${W}x${H}, ${png.length} bytes -> ${out}`);
