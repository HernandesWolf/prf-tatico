/**
 * Validação estrutural compartilhada do catálogo de questões.
 *
 * Fonte única das regras usadas tanto pelo CI
 * (scripts/check-question-drafts.mjs, via `content:check-drafts`) quanto
 * pelo portão de publicação (scripts/publish-question-drafts.mjs), para que
 * nenhum lote seja publicado sem passar exatamente pelas mesmas regras que
 * o CI aplica — mesmo se chegar à main fora de um pull request.
 */

export const REQUIRED_FIELDS = [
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

/** Normalização de enunciado usada na detecção de duplicidades. */
export function normalizePrompt(prompt) {
  return prompt.trim().toLocaleLowerCase("pt-BR").replace(/\s+/g, " ");
}

/**
 * Valida arquivos de questões já parseados.
 *
 * @param {Array<{ file: string, questions: unknown }>} entries
 *   Arquivos a validar estruturalmente.
 * @param {{ existingPrompts?: Map<string, string> }} [options]
 *   Enunciados já existentes fora de `entries` (ex.: restante do catálogo),
 *   mapeando enunciado normalizado -> origem, para detectar duplicidade
 *   contra o catálogo sem revalidar a estrutura dele.
 * @returns {{ errors: string[], total: number }}
 */
export function validateQuestionFiles(entries, { existingPrompts = new Map() } = {}) {
  const seen = new Map(existingPrompts);
  const errors = [];
  let total = 0;

  const fail = (file, index, message) => {
    errors.push(`${file}[${index + 1}]: ${message}`);
  };

  for (const { file, questions } of entries) {
    if (!Array.isArray(questions)) {
      errors.push(`${file}: a raiz precisa ser um array.`);
      continue;
    }

    questions.forEach((question, index) => {
      total += 1;
      for (const key of REQUIRED_FIELDS) {
        if (question[key] === undefined || question[key] === null) {
          fail(file, index, `campo obrigatório ausente: ${key}`);
        }
      }

      if (typeof question.prompt !== "string" || !question.prompt.trim()) {
        fail(file, index, "enunciado vazio.");
      } else {
        const normalized = normalizePrompt(question.prompt);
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

  return { errors, total };
}
