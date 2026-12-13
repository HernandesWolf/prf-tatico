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
