/**
 * Agregações puras do painel de audiência (somente admin).
 *
 * Janelas móveis honestas: "últimas 24h", "últimos 7 dias" e
 * "últimos 30 dias" a partir do instante da consulta — sem fingir
 * fronteira de calendário que a fonte não garante.
 */

export type AudienceWindows = {
  last24h: number;
  last7d: number;
  last30d: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function windowStart(now: Date, days: number): Date {
  return new Date(now.getTime() - days * DAY_MS);
}

/** Conta registros com created_at dentro de cada janela móvel. */
export function countByWindow(createdAts: string[], now: Date): AudienceWindows {
  const t24 = windowStart(now, 1).getTime();
  const t7 = windowStart(now, 7).getTime();
  const t30 = windowStart(now, 30).getTime();
  const result: AudienceWindows = { last24h: 0, last7d: 0, last30d: 0 };
  for (const createdAt of createdAts) {
    const time = new Date(createdAt).getTime();
    if (Number.isNaN(time)) continue;
    if (time >= t24) result.last24h += 1;
    if (time >= t7) result.last7d += 1;
    if (time >= t30) result.last30d += 1;
  }
  return result;
}

export type ActivitySignal = { user_id: string; created_at: string };

/** Usuários distintos com pelo menos um sinal de atividade em cada janela. */
export function distinctActiveByWindow(signals: ActivitySignal[], now: Date): AudienceWindows {
  const t24 = windowStart(now, 1).getTime();
  const t7 = windowStart(now, 7).getTime();
  const t30 = windowStart(now, 30).getTime();
  const sets = {
    last24h: new Set<string>(),
    last7d: new Set<string>(),
    last30d: new Set<string>(),
  };
  for (const signal of signals) {
    const time = new Date(signal.created_at).getTime();
    if (Number.isNaN(time) || !signal.user_id) continue;
    if (time >= t24) sets.last24h.add(signal.user_id);
    if (time >= t7) sets.last7d.add(signal.user_id);
    if (time >= t30) sets.last30d.add(signal.user_id);
  }
  return {
    last24h: sets.last24h.size,
    last7d: sets.last7d.size,
    last30d: sets.last30d.size,
  };
}

/** Somente o papel admin enxerga a audiência — moderador não basta. */
export function canViewAudience(roles: string[]): boolean {
  return roles.includes("admin");
}
