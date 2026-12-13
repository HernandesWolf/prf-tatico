// Materializa public/og-image.jpg (1200x630) a partir da capa oficial do
// projeto, aprovada em 2026-12-13 ("Estude com método. Avance com precisão.").
// A arte fica versionada como base64 em scripts/assets/og-image.jpg.b64 para o
// repositório seguir só com arquivos de texto; o JPG é artefato de build,
// gerado em CI/Vercel e fora do Git (ver .gitignore).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const encoded = readFileSync(resolve(here, "assets", "og-image.jpg.b64"), "utf8");
const image = Buffer.from(encoded.replace(/\s+/g, ""), "base64");
if (image.length < 3 || image[0] !== 0xff || image[1] !== 0xd8 || image[2] !== 0xff) {
  throw new Error("scripts/assets/og-image.jpg.b64 não contém um JPEG válido");
}
const out = resolve(here, "..", "public", "og-image.jpg");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, image);
console.log(`og-image.jpg gerado: 1200x630, ${image.length} bytes -> ${out}`);
