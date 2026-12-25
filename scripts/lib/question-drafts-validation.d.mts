export const REQUIRED_FIELDS: string[];

export function normalizePrompt(prompt: string): string;

export function validateQuestionFiles(
  entries: Array<{ file: string; questions: unknown }>,
  options?: { existingPrompts?: Map<string, string> },
): { errors: string[]; total: number };
