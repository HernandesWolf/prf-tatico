#!/usr/bin/env node
// Verifica se o trecho literal (law_ref.quote) de cada questão existe no texto oficial da lei.
// Uso: node scripts/verify-law-quotes.mjs <questoes.json> [pasta-das-leis=data/legislation]
// Cada questão precisa de: law_ref: { law: "ctb", article: "art. 165", quote: "trecho literal" }
// A lei "ctb" é lida de <pasta>/ctb.txt (texto compilado, salvo em .txt UTF-8).
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const norm = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[“”"'’‘]/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();

const [file, dir = "data/legislation"] = process.argv.slice(2);
if (!file) {
  console.error("Uso: verify-law-quotes.mjs <questoes.json> [pasta-leis]");
  process.exit(2);
}

const laws = new Map();
const lawText = (id) => {
  if (!laws.has(id)) {
    const p = join(dir, `${id}.txt`);
    laws.set(id, existsSync(p) ? norm(readFileSync(p, "utf8")) : null);
  }
  return laws.get(id);
};

let ok = 0,
  bad = 0;
for (const [i, q] of JSON.parse(readFileSync(file, "utf8")).entries()) {
  const ref = q.law_ref;
  const fail = (why) => {
    bad += 1;
    console.log(`✗ #${i + 1}: ${why}`);
  };
  if (!ref?.law || !ref.quote || !ref.article) {
    fail("sem law_ref (law, article, quote)");
    continue;
  }
  const text = lawText(ref.law);
  if (!text) {
    fail(`texto da lei "${ref.law}" não encontrado em ${dir}`);
    continue;
  }
  const quote = norm(ref.quote);
  if (quote.length < 25) {
    fail("trecho curto demais para verificar");
    continue;
  }
  if (!text.includes(quote)) {
    fail(`trecho NÃO encontrado em ${ref.law} (${ref.article})`);
    continue;
  }
  ok += 1;
}
console.log(`\n${ok} verificadas, ${bad} reprovadas`);
process.exit(bad ? 1 : 0);
