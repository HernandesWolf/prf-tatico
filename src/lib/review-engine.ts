import { createEmptyCard, fsrs, type Card, type Grade } from "ts-fsrs";
import { z } from "zod";
const storedCard = z.object({
  due: z.string(),
  stability: z.number(),
  difficulty: z.number(),
  elapsed_days: z.number(),
  scheduled_days: z.number(),
  reps: z.number(),
  lapses: z.number(),
  state: z.number().int().min(0).max(3),
  learning_steps: z.number().optional(),
  last_review: z.string().optional(),
});
export function scheduleReview(
  state: unknown,
  rating: Grade,
  now: Date,
  retention = 0.9,
  maxInterval = 365,
) {
  const parsed = state == null ? null : storedCard.parse(state);
  const card: Card = parsed
    ? ({
        ...parsed,
        learning_steps: parsed.learning_steps ?? 0,
        due: new Date(parsed.due),
        ...(parsed.last_review ? { last_review: new Date(parsed.last_review) } : {}),
      } as Card)
    : createEmptyCard(now);
  const engine = fsrs({
    request_retention: retention,
    maximum_interval: maxInterval,
    enable_fuzz: false,
  });
  const next = engine.next(card, now, rating).card;
  return {
    due_at: next.due.toISOString(),
    fsrs_card: JSON.parse(JSON.stringify(next)) as Record<string, string | number>,
  };
}
export function reviewQueue<T extends { due_at: string; id: string }>(
  cards: T[],
  now: Date,
  limit: number,
): T[] {
  return cards
    .filter((c) => new Date(c.due_at).getTime() <= now.getTime())
    .sort((a, b) => a.due_at.localeCompare(b.due_at) || a.id.localeCompare(b.id))
    .slice(0, limit);
}
