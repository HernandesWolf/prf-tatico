#!/usr/bin/env node
/**
 * Publica lotes de questões verificadas (data/content/drafts/*.json) no
 * catálogo institucional (public.practice_questions, editorial_status='published').
 *
 * Uso:
 *   node scripts/publish-question-drafts.mjs --dry-run
 *   node scripts/publish-question-drafts.mjs --reviewed-by-email=<teu-email>
 *
 * SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são lidos do arquivo .env local
 * (nunca commitado); variáveis de ambiente têm prioridade sobre o .env.
 *
 * Sem argumentos publica os lotes verificados 003 (CTB) e 004 (CP).
 * Idempotente: questões já publicadas com o mesmo enunciado são puladas.
 * A chave service role nunca deve ser commitada nem exposta no cliente.
 *
 * Portão de validação: antes de qualquer conexão ou escrita, os lotes alvo
 * passam pela MESMA validação estrutural do CI (content:check-drafts,
 * módulo scripts/lib/question-drafts-validation.mjs), incluindo
 * duplicidade de enunciado contra o restante do catálogo versionado.
 * Se qualquer lote falhar, nada é publicado (tudo ou nada) e o processo
 * sai com código != 0 — mesmo que o lote tenha chegado à main fora de PR.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  normalizePrompt,
  validateQuestionFiles,
} from "./lib/question-drafts-validation.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const emailArg = args.find((a) => a.startsWith("--reviewed-by-email="));
const files = args.filter((a) => a !== "--dry-run" && !a.startsWith("--reviewed-by-email="));

/** Carrega o .env local (ignorado pelo Git) sem sobrescrever o ambiente. */
function loadDotEnv() {
  const path = join(root, ".env");
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match || process.env[match[1]] !== undefined) continue;
    process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
  }
}
loadDotEnv();
const targets =
  files.length > 0
    ? files
    : [
        "data/content/drafts/lote-003-ctb-verificado.json",
        "data/content/drafts/lote-004-cp-verificado.json",
      ];

function readDraftFile(path, label) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new Error(`${label}: JSON inválido — ${error.message}`);
  }
}

/**
 * Enunciados do restante do catálogo versionado (data/content/drafts),
 * excluindo os próprios arquivos alvo, para detectar duplicidade contra
 * lotes já existentes sem revalidar a estrutura deles.
 */
function catalogPromptsExcluding(targetPaths) {
  const directory = join(root, "data/content/drafts");
  const existing = new Map();
  if (!existsSync(directory)) return existing;
  for (const file of readdirSync(directory).filter((name) => name.endsWith(".json")).sort()) {
    const path = join(directory, file);
    if (targetPaths.has(path)) continue;
    const questions = readDraftFile(path, file);
    if (!Array.isArray(questions)) continue;
    questions.forEach((question, index) => {
      if (typeof question?.prompt === "string" && question.prompt.trim()) {
        const normalized = normalizePrompt(question.prompt);
        if (!existing.has(normalized)) existing.set(normalized, `${file}[${index + 1}]`);
      }
    });
  }
  return existing;
}

function loadQuestions() {
  const entries = targets.map((file) => {
    const path = resolve(root, file);
    return { file: basename(path), label: file, path, questions: readDraftFile(path, file) };
  });

  const { errors } = validateQuestionFiles(entries, {
    existingPrompts: catalogPromptsExcluding(new Set(entries.map(({ path }) => path))),
  });
  if (errors.length) {
    throw new Error(
      `Validação estrutural falhou (${errors.length} problema(s)) — nada foi publicado:\n` +
        errors.map((error) => `- ${error}`).join("\n"),
    );
  }

  const questions = [];
  for (const { file, label, questions: data } of entries) {
    for (const q of data) questions.push({ file, q });
    console.log(`${label}: ${data.length} questões validadas`);
  }
  return questions;
}

function toRow(q, reviewedBy) {
  const { law_ref, ...rest } = q; // law_ref é evidência de verificação, sem coluna no banco
  return {
    ...rest,
    user_id: null,
    editorial_status: "published",
    reviewed_by: reviewedBy,
    reviewed_at: new Date().toISOString(),
    answer_key_version: 1,
  };
}

async function main() {
  const questions = loadQuestions();
  console.log(`Total: ${questions.length} questões`);
  if (dryRun) {
    console.log("Dry-run: nenhuma escrita feita. Exemplo de linha:");
    console.log(JSON.stringify(toRow(questions[0].q, "<REVIEWED_BY>"), null, 1).slice(0, 600));
    return;
  }

  const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const { SUPABASE_SERVICE_ROLE_KEY, REVIEWED_BY } = process.env;
  const REVIEWED_BY_EMAIL =
    emailArg?.slice("--reviewed-by-email=".length) || process.env.REVIEWED_BY_EMAIL;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || (!REVIEWED_BY && !REVIEWED_BY_EMAIL)) {
    throw new Error(
      "Preencha SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no arquivo .env local e informe o revisor com --reviewed-by-email=<teu-email> (conta criada em /auth)",
    );
  }
  const headers = {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    "Content-Type": "application/json",
  };
  let reviewedBy = REVIEWED_BY;
  if (!reviewedBy) {
    const usersRes = await fetch(
      `${SUPABASE_URL.replace(/\/$/, "")}/auth/v1/admin/users?per_page=200`,
      { headers },
    );
    if (!usersRes.ok) throw new Error(`Busca de usuários falhou: ${usersRes.status}`);
    const { users } = await usersRes.json();
    const reviewer = users.find((u) => u.email?.toLowerCase() === REVIEWED_BY_EMAIL.toLowerCase());
    if (!reviewer) {
      throw new Error(
        `Revisor ${REVIEWED_BY_EMAIL} não encontrado no Supabase Auth — crie a conta em /auth primeiro`,
      );
    }
    reviewedBy = reviewer.id;
  }
  const base = `${SUPABASE_URL.replace(/\/$/, "")}/rest/v1/practice_questions`;

  const existingRes = await fetch(
    `${base}?select=prompt&editorial_status=eq.published&limit=10000`,
    { headers },
  );
  if (!existingRes.ok) throw new Error(`Consulta de existentes falhou: ${existingRes.status}`);
  const existing = new Set((await existingRes.json()).map((r) => r.prompt));

  const rows = questions
    .filter(({ q }) => !existing.has(q.prompt))
    .map(({ q }) => toRow(q, reviewedBy));
  console.log(`Já publicadas (puladas): ${questions.length - rows.length}`);
  if (rows.length === 0) return console.log("Nada novo para publicar.");

  const insertRes = await fetch(base, {
    method: "POST",
    headers: { ...headers, Prefer: "return=minimal" },
    body: JSON.stringify(rows),
  });
  if (!insertRes.ok) {
    throw new Error(`Insert falhou: ${insertRes.status} ${await insertRes.text()}`);
  }
  console.log(`Publicadas agora: ${rows.length}`);
}

main().catch((err) => {
  console.error(`ERRO: ${err.message}`);
  process.exit(1);
});
