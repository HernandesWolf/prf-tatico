// Verifica se as URLs dos catálogos ainda respondem. Não baixa nem salva arquivos.
// Uso: node scripts/check-catalog-links.mjs
import { readFileSync } from "node:fs";

const files = ["data/catalog/prf-historical-sources.json", "data/catalog/legislation-sources.json"];
const urls = new Set();
const collect = (value) => {
  if (Array.isArray(value)) value.forEach(collect);
  else if (value && typeof value === "object") {
    for (const [key, inner] of Object.entries(value)) {
      if ((key === "sourceUrl" || key === "officialPortalUrl") && typeof inner === "string")
        urls.add(inner);
      else collect(inner);
    }
  }
};
for (const file of files) collect(JSON.parse(readFileSync(file, "utf8")));

let failures = 0;
for (const url of urls) {
  try {
    let response = await fetch(url, { method: "HEAD", redirect: "follow" });
    if (response.status === 405 || response.status === 403) {
      response = await fetch(url, {
        method: "GET",
        redirect: "follow",
        headers: { Range: "bytes=0-0" },
      });
    }
    const ok = response.ok || response.status === 206;
    if (!ok) failures += 1;
    console.log(`${ok ? "OK  " : "FAIL"} ${response.status} ${url}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL ERR ${url} (${error.message})`);
  }
}
console.log(`\n${urls.size - failures}/${urls.size} URLs responderam.`);
process.exit(failures > 0 ? 1 : 0);
