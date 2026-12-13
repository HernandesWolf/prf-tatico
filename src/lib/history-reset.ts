// Reset do histórico pessoal: apaga somente dados de desempenho do próprio
// usuário. Conta, perfil, metas e catálogo compartilhado ficam intactos.
// A ordem respeita as FKs (filhos antes dos pais); exclusões são sempre
// filtradas por user_id no servidor, nunca por id vindo do cliente.

export const RESET_CONFIRMATION_WORD = "RESETAR";

export function isResetConfirmed(typed: string): boolean {
  return typed.trim() === RESET_CONFIRMATION_WORD;
}

/** Tabelas pessoais apagadas no reset, em ordem segura para FKs. */
export const HISTORY_RESET_TABLES = [
  "card_reviews",
  "review_cards",
  "error_notebook",
  "question_attempts",
  "question_favorites",
  "exam_sheet_attempts",
  "essay_attempts",
  "study_sessions",
  "user_edital_progress",
] as const;

export type HistoryResetTable = (typeof HISTORY_RESET_TABLES)[number];

/** Chaves de rascunho local que também somem no reset (simulado, folha, redação). */
export function isLocalDraftKey(key: string): boolean {
  return (
    key.startsWith("prf-tatico:simulado:") ||
    key.startsWith("prf-tatico:folha:") ||
    key === "prf-tatico:redacao-rascunho"
  );
}
