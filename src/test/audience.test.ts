import { describe, expect, it } from "vitest";
import { canViewAudience, countByWindow, distinctActiveByWindow } from "@/lib/audience";

const now = new Date("2026-12-13T18:00:00.000Z");
const hoursAgo = (h: number) => new Date(now.getTime() - h * 60 * 60 * 1000).toISOString();

describe("canViewAudience", () => {
  it("libera somente admin", () => {
    expect(canViewAudience(["admin"])).toBe(true);
    expect(canViewAudience(["admin", "moderator"])).toBe(true);
  });

  it("nega moderador e usuário comum", () => {
    expect(canViewAudience(["moderator"])).toBe(false);
    expect(canViewAudience([])).toBe(false);
  });
});

describe("countByWindow", () => {
  it("conta novos cadastros nas janelas móveis", () => {
    const created = [
      hoursAgo(1),
      hoursAgo(30),
      hoursAgo(24 * 6),
      hoursAgo(24 * 20),
      hoursAgo(24 * 40),
    ];
    expect(countByWindow(created, now)).toEqual({ last24h: 1, last7d: 3, last30d: 4 });
  });

  it("ignora datas inválidas", () => {
    expect(countByWindow(["não-é-data"], now)).toEqual({ last24h: 0, last7d: 0, last30d: 0 });
  });
});

describe("distinctActiveByWindow", () => {
  it("conta usuários distintos, sem duplicar sinais da mesma pessoa", () => {
    const signals = [
      { user_id: "a", created_at: hoursAgo(2) },
      { user_id: "a", created_at: hoursAgo(3) },
      { user_id: "b", created_at: hoursAgo(24 * 3) },
      { user_id: "c", created_at: hoursAgo(24 * 15) },
      { user_id: "d", created_at: hoursAgo(24 * 60) },
    ];
    expect(distinctActiveByWindow(signals, now)).toEqual({
      last24h: 1,
      last7d: 2,
      last30d: 3,
    });
  });
});
