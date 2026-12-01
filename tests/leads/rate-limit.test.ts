import { beforeEach, describe, expect, it, vi } from "vitest";

const { findMany } = vi.hoisted(() => ({ findMany: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { search: { findMany } } }));

import { checkSearchRateLimit, SEARCH_LIMIT, SEARCH_WINDOW_MINUTES } from "@/lib/leads/rate-limit";

const now = new Date("2026-11-30T12:00:00Z");
const minutesAgo = (m: number) => ({ createdAt: new Date(now.getTime() - m * 60_000) });

describe("checkSearchRateLimit", () => {
  beforeEach(() => {
    findMany.mockReset();
  });

  it("only counts this user's searches inside the window", async () => {
    findMany.mockResolvedValue([]);
    await checkSearchRateLimit("user-1", now);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: "user-1",
          createdAt: { gte: new Date(now.getTime() - SEARCH_WINDOW_MINUTES * 60_000) },
        },
      }),
    );
  });

  it(`allows a search below ${SEARCH_LIMIT} recent searches`, async () => {
    findMany.mockResolvedValue(Array.from({ length: SEARCH_LIMIT - 1 }, (_, i) => minutesAgo(i)));
    await expect(checkSearchRateLimit("user-1", now)).resolves.toEqual({ ok: true });
  });

  it("blocks at the limit and says when the oldest search frees a slot", async () => {
    // Oldest search was 7 minutes ago, so a slot frees up in 3 minutes (10-minute window).
    findMany.mockResolvedValue([
      minutesAgo(7),
      minutesAgo(5),
      minutesAgo(3),
      minutesAgo(2),
      minutesAgo(1),
    ]);
    await expect(checkSearchRateLimit("user-1", now)).resolves.toEqual({
      ok: false,
      retryInMinutes: 3,
    });
  });

  it("never says 'try again in 0 minutes'", async () => {
    findMany.mockResolvedValue(
      Array.from({ length: SEARCH_LIMIT }, () => minutesAgo(SEARCH_WINDOW_MINUTES - 0.1)),
    );
    await expect(checkSearchRateLimit("user-1", now)).resolves.toEqual({
      ok: false,
      retryInMinutes: 1,
    });
  });
});
