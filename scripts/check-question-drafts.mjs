import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const directory = join(process.cwd(), "data/content/drafts");
const files = (await readdir(directory)).filter((file) => file.endsWith(".json")).sort();
const required = [
  "prompt",
  "options",
  "correct_index",
  "explanation",
  "subject",
  "topic",
  "question_type",
  "difficulty",
  "board",
  "source",
  "origin_type",
  "rights",
  "rights_evidence",
  "edital_code",
  "tags",
];
const allowedTypes = new Set(["certo_errado", "multipla_escolha"]);
const allowedDifficulties = new Set(["facil", "media", "dificil"]);
const allowedOrigins = new Set(["official", "adapted", "platform_authored", "ai_generated"]);
const allowedRights = new Set(["propria", "licenciada", "publica"]);
const seen = new Map();
const errors = [];
let total = 0;

function fail(file, index, message) {
  errors.push(`${file}[${index + 1}]: ${message}`);
}

for (const file of files) {
  let questions;
  try {
    questions = JSON.parse(await readFile(join(directory, file), "utf8"));
  } catch (error) {
    errors.push(`${file}: JSON inválido — ${error.message}`);
    continue;
  }
  if (!Array.isArray(questions)) {
    errors.push(`${file}: a raiz precisa ser um array.`);
    continue;
  }

  questions.forEach((question, index) => {
    total += 1;
    for (const key of required) {
      if (question[key] === undefined || question[key] === null) {
        fail(file, index, `campo obrigatório ausente: ${key}`);
      }
    }

    if (typeof question.prompt !== "string" || !question.prompt.trim()) {
      fail(file, index, "enunciado vazio.");
    } else {
      const normalized = question.prompt.trim().toLocaleLowerCase("pt-BR").replace(/\s+/g, " ");
      if (seen.has(normalized)) {
        fail(file, index, `enunciado duplicado com ${seen.get(normalized)}.`);
      } else {
        seen.set(normalized, `${file}[${index + 1}]`);
      }
    }

    if (
      !Array.isArray(question.options) ||
      question.options.length < 2 ||
      question.options.length > 5 ||
      question.options.some((option) => typeof option !== "string" || !option.trim())
    ) {
      fail(file, index, "alternativas inválidas (exigidas de 2 a 5 opções não vazias).");
    } else if (
      !Number.isInteger(question.correct_index) ||
      question.correct_index < 0 ||
      question.correct_index >= question.options.length
    ) {
      fail(file, index, "correct_index fora do intervalo das alternativas.");
    }

    if (!allowedTypes.has(question.question_type))
      fail(file, index, "question_type não reconhecido.");
    if (
      question.question_type === "certo_errado" &&
      (question.options?.length !== 2 ||
        question.options[0] !== "Certo" ||
        question.options[1] !== "Errado")
    ) {
      fail(file, index, "itens certo/errado devem usar exatamente as opções Certo e Errado.");
    }
    if (!allowedDifficulties.has(question.difficulty))
      fail(file, index, "difficulty não reconhecida.");
    if (!allowedOrigins.has(question.origin_type))
      fail(file, index, "origin_type não reconhecido.");
    if (!allowedRights.has(question.rights)) fail(file, index, "rights não reconhecido.");
    if (
      question.rights === "licenciada" &&
      !(typeof question.license_name === "string" && question.license_name.trim())
    ) {
      fail(file, index, "conteúdo licenciado precisa identificar license_name.");
    }
    if (question.source_url !== null && question.source_url !== undefined) {
      try {
        new URL(question.source_url);
      } catch {
        fail(file, index, "source_url não é uma URL válida.");
      }
    }
    if (
      question.origin_type === "ai_generated" &&
      !/ia|intelig[eê]ncia artificial|gerad[ao] com ia/i.test(question.source ?? "")
    ) {
      fail(file, index, "questão gerada por IA precisa declarar sua origem no campo source.");
    }
    if (typeof question.rights_evidence !== "string" || !question.rights_evidence.trim()) {
      fail(file, index, "rights_evidence precisa registrar a situação dos direitos.");
    }
    if (!Array.isArray(question.tags)) fail(file, index, "tags precisa ser um array.");
  });
}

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
