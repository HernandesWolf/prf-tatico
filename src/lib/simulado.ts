// Regras determinísticas do simulado Certo/Errado.
// Pontuação líquida no estilo CEBRASPE: acerto +1, erro -1, em branco 0.

export type SimuladoItemResult = {
  subject: string;
  /** null = item deixado em branco */
  isCorrect: boolean | null;
};

export type SimuladoTally = {
  total: number;
  correct: number;
  wrong: number;
  blank: number;
  net: number;
};

const emptyTally = (): SimuladoTally => ({ total: 0, correct: 0, wrong: 0, blank: 0, net: 0 });

function add(tally: SimuladoTally, isCorrect: boolean | null) {
  tally.total += 1;
  if (isCorrect === null) tally.blank += 1;
  else if (isCorrect) tally.correct += 1;
  else tally.wrong += 1;
  tally.net = tally.correct - tally.wrong;
}

export function scoreSimulado(items: SimuladoItemResult[]) {
  const overall = emptyTally();
  const subjects = new Map<string, SimuladoTally>();
  for (const item of items) {
    add(overall, item.isCorrect);
    const tally = subjects.get(item.subject) ?? emptyTally();
    add(tally, item.isCorrect);
    subjects.set(item.subject, tally);
  }
  const bySubject = [...subjects]
    .map(([subject, tally]) => ({ subject, ...tally }))
    .sort((a, b) => a.subject.localeCompare(b.subject, "pt-BR"));
  return { overall, bySubject };
}

export function shuffle<T>(values: readonly T[], random: () => number = Math.random): T[] {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

export function formatClock(totalSeconds: number) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = String(Math.floor((safe % 3600) / 60)).padStart(2, "0");
  const seconds = String(safe % 60).padStart(2, "0");
  return hours ? `${hours}:${minutes}:${seconds}` : `${minutes}:${seconds}`;
}

/**
 * Intenção vs. teste real: abrir o simulado só para conferir não é desempenho.
 * - "vazio": nenhuma resposta — descartar, sem nota e sem registro na evolução.
 * - "parcial": respostas em parte dos itens — só registra se o usuário
 *   confirmar explicitamente que quer finalizar assim; sair/descartar não registra.
 * - "completo": todos os itens respondidos.
 */
export type SimuladoFinishKind = "vazio" | "parcial" | "completo";

export function classifySimuladoFinish(answered: number, total: number): SimuladoFinishKind {
  if (answered <= 0) return "vazio";
  if (answered < total) return "parcial";
  return "completo";
}

/**
 * Distribuição da prova objetiva PRF/CEBRASPE (120 itens), conforme o
 * blueprint versionado em data/catalog/prf-2021-exam-blueprint.json
 * (fonte: Escuta Policial, CC BY 4.0, conferência oficial pendente contra
 * o caderno Cebraspe PRF 2021). Ordem = ordem dos itens na prova.
 */
export type ExamBlueprintEntry = { subject: string; block: "I" | "II" | "III"; items: number };

export const PRF_EXAM_BLUEPRINT: readonly ExamBlueprintEntry[] = [
  { subject: "Língua Estrangeira", block: "I", items: 8 },
  { subject: "Língua Portuguesa", block: "I", items: 18 },
  { subject: "Raciocínio Lógico-Matemático", block: "I", items: 6 },
  { subject: "Informática", block: "I", items: 7 },
  { subject: "Física", block: "I", items: 5 },
  { subject: "Ética e Cidadania", block: "I", items: 6 },
  { subject: "Geopolítica", block: "I", items: 5 },
  { subject: "Legislação de Trânsito", block: "II", items: 30 },
  { subject: "Direito Administrativo", block: "III", items: 7 },
  { subject: "Direito Constitucional", block: "III", items: 7 },
  { subject: "Direito Penal", block: "III", items: 5 },
  { subject: "Direito Processual Penal", block: "III", items: 5 },
  { subject: "Legislação Especial", block: "III", items: 6 },
  { subject: "Direitos Humanos", block: "III", items: 5 },
];

export const PRF_EXAM_TOTAL_ITEMS = PRF_EXAM_BLUEPRINT.reduce((sum, e) => sum + e.items, 0);

export type ForeignLanguage = "ingles" | "espanhol";

export const FOREIGN_LANGUAGE_LABELS: Record<ForeignLanguage, string> = {
  ingles: "Inglês",
  espanhol: "Espanhol",
};

/**
 * Identifica a língua de um item de Língua Estrangeira pelo tópico ou pelas
 * tags do catálogo (lotes da fábrica usam topic/tags "Inglês"/"Espanhol").
 * Item sem marcação não entra em nenhuma das duas opções: na prova real o
 * candidato responde só a língua escolhida na inscrição, nunca as duas.
 */
export function foreignLanguageOf(question: {
  topic?: string;
  tags?: readonly string[];
}): ForeignLanguage | null {
  const marks = [question.topic ?? "", ...(question.tags ?? [])]
    .join(" ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (/\bingles\b|\benglish\b/.test(marks)) return "ingles";
  if (/\bespanhol\b|\bspanish\b/.test(marks)) return "espanhol";
  return null;
}

export type FullExamSlot<T> = { subject: string; block: "I" | "II" | "III"; question: T };
export type FullExamCoverage = {
  subject: string;
  block: "I" | "II" | "III";
  target: number;
  included: number;
};

/**
 * Monta a prova completa a partir do acervo disponível, na ordem da prova.
 * Honestidade: disciplina sem acervo suficiente entra com o que existe
 * (podendo ser zero) e a cobertura reporta alvo vs. incluído — nunca
 * repete questão nem finge o total de 120.
 */
export function buildFullExam<
  T extends { id: string; subject: string; topic?: string; tags?: readonly string[] },
>(
  available: readonly T[],
  random: () => number = Math.random,
  foreignLanguage: ForeignLanguage = "ingles",
): { slots: FullExamSlot<T>[]; coverage: FullExamCoverage[]; missingSubjects: string[] } {
  const bySubject = new Map<string, T[]>();
  for (const q of available) {
    const list = bySubject.get(q.subject) ?? [];
    if (!list.some((item) => item.id === q.id)) list.push(q);
    bySubject.set(q.subject, list);
  }
  const slots: FullExamSlot<T>[] = [];
  const coverage: FullExamCoverage[] = [];
  for (const entry of PRF_EXAM_BLUEPRINT) {
    const isForeign = entry.subject === "Língua Estrangeira";
    const subjectPool = bySubject.get(entry.subject) ?? [];
    // Só a língua escolhida entra; a outra nunca completa a cota.
    const eligible = isForeign
      ? subjectPool.filter((q) => foreignLanguageOf(q) === foreignLanguage)
      : subjectPool;
    const pool = shuffle(eligible, random);
    const picked = pool.slice(0, entry.items);
    const label = isForeign
      ? `Língua Estrangeira — ${FOREIGN_LANGUAGE_LABELS[foreignLanguage]}`
      : entry.subject;
    for (const question of picked) slots.push({ subject: label, block: entry.block, question });
    coverage.push({
      subject: label,
      block: entry.block,
      target: entry.items,
      included: picked.length,
    });
  }
  return {
    slots,
    coverage,
    missingSubjects: coverage.filter((c) => c.included < c.target).map((c) => c.subject),
  };
}

export function blockOfSubject(subject: string): "I" | "II" | "III" | null {
  if (subject.startsWith("Língua Estrangeira")) return "I";
  return PRF_EXAM_BLUEPRINT.find((e) => e.subject === subject)?.block ?? null;
}

/** Nota líquida por bloco do edital (I, II, III). */
export function scoreByBlock(items: SimuladoItemResult[]) {
  const blocks = new Map<string, SimuladoTally>();
  for (const item of items) {
    const block = blockOfSubject(item.subject);
    if (!block) continue;
    const tally = blocks.get(block) ?? emptyTally();
    add(tally, item.isCorrect);
    blocks.set(block, tally);
  }
  return [...blocks]
    .map(([block, tally]) => ({ block, ...tally }))
    .sort((a, b) => a.block.localeCompare(b.block));
}

/**
 * Troca a língua estrangeira no meio da prova: substitui só os itens de
 * Língua Estrangeira, nas mesmas posições, preservando respostas, tempo e
 * ordem dos demais itens. Retorna null se o acervo da nova língua não
 * cobre as posições — nunca completa com a outra língua.
 */
export function swapForeignLanguage<
  E extends {
    question: { id: string; subject: string; topic?: string; tags?: readonly string[] };
    label?: string;
    selected: number | null;
  },
  Q extends { id: string; subject: string; topic?: string; tags?: readonly string[] },
>(
  entries: readonly E[],
  pool: readonly Q[],
  language: ForeignLanguage,
  makeEntry: (question: Q, label: string) => E,
  random: () => number = Math.random,
): E[] | null {
  const positions = entries
    .map((entry, index) => (entry.question.subject === "Língua Estrangeira" ? index : -1))
    .filter((index) => index >= 0);
  const eligible = pool.filter(
    (q) => q.subject === "Língua Estrangeira" && foreignLanguageOf(q) === language,
  );
  const unique = [...new Map(eligible.map((q) => [q.id, q])).values()];
  if (unique.length < positions.length) return null;
  const picked = shuffle(unique, random).slice(0, positions.length);
  const label = `Língua Estrangeira — ${FOREIGN_LANGUAGE_LABELS[language]}`;
  const next = [...entries];
  positions.forEach((position, i) => {
    next[position] = makeEntry(picked[i]!, label);
  });
  return next;
}
