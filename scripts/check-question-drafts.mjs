import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { validateQuestionFiles } from "./lib/question-drafts-validation.mjs";

const directory = join(process.cwd(), "data/content/drafts");
const files = (await readdir(directory)).filter((file) => file.endsWith(".json")).sort();
const entries = [];
const errors = [];

for (const file of files) {
  try {
    entries.push({ file, questions: JSON.parse(await readFile(join(directory, file), "utf8")) });
  } catch (error) {
    errors.push(`${file}: JSON inválido — ${error.message}`);
  }
}

const validation = validateQuestionFiles(entries);
errors.push(...validation.errors);
const total = validation.total;

if (errors.length) {
  console.error(`Falha na validação: ${errors.length} problema(s) em ${total} questão(ões).`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(
    `Catálogo de rascunhos válido: ${total} questão(ões) em ${files.length} arquivo(s), sem duplicidades estruturais.`,
  );
  console.log(
    "Aprovação estrutural não substitui revisão pedagógica, checagem de gabarito ou validação jurídica.",
  );
}
