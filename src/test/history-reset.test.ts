import { describe, expect, it } from "vitest";
import { HISTORY_RESET_TABLES, isLocalDraftKey, isResetConfirmed } from "@/lib/history-reset";

describe("reset de histórico", () => {
  it("exige digitar RESETAR exatamente", () => {
    expect(isResetConfirmed("RESETAR")).toBe(true);
    expect(isResetConfirmed(" RESETAR ")).toBe(true);
    expect(isResetConfirmed("resetar")).toBe(false);
    expect(isResetConfirmed("")).toBe(false);
    expect(isResetConfirmed("RESETAR!")).toBe(false);
  });

  it("apaga só tabelas de desempenho do usuário, nunca conta/perfil/catálogo", () => {
    expect(HISTORY_RESET_TABLES).toContain("question_attempts");
    expect(HISTORY_RESET_TABLES).toContain("error_notebook");
    expect(HISTORY_RESET_TABLES).toContain("review_cards");
    expect(HISTORY_RESET_TABLES).toContain("card_reviews");
    expect(HISTORY_RESET_TABLES).toContain("exam_sheet_attempts");
    expect(HISTORY_RESET_TABLES).toContain("essay_attempts");
    expect(HISTORY_RESET_TABLES).toContain("study_sessions");
    expect(HISTORY_RESET_TABLES).toContain("user_edital_progress");
    for (const protectedTable of ["profiles", "user_roles", "practice_questions", "edital_items"]) {
      expect(HISTORY_RESET_TABLES).not.toContain(protectedTable);
    }
    // Filhos antes dos pais (FKs).
    expect(HISTORY_RESET_TABLES.indexOf("card_reviews")).toBeLessThan(
      HISTORY_RESET_TABLES.indexOf("review_cards"),
    );
  });

  it("limpa rascunhos locais de simulado, folha e redação", () => {
    expect(isLocalDraftKey("prf-tatico:simulado:u1")).toBe(true);
    expect(isLocalDraftKey("prf-tatico:folha:s1")).toBe(true);
    expect(isLocalDraftKey("prf-tatico:redacao-rascunho")).toBe(true);
    expect(isLocalDraftKey("prf-tatico:tema")).toBe(false);
  });
});
