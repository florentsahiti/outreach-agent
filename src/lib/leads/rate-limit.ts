import { db } from "@/lib/db";

// Each search costs API calls to the sources and to OpenAI, so one user can't start too many.
export const SEARCH_LIMIT = 5;
export const SEARCH_WINDOW_MINUTES = 10;

export type RateLimitResult = { ok: true } | { ok: false; retryInMinutes: number };

// "At most SEARCH_LIMIT searches per user in the last SEARCH_WINDOW_MINUTES minutes".
// It counts the Search rows we already save, so it needs no extra table or Redis, and it works
// across serverless instances (an in-memory counter would reset on every cold start on Vercel).
// Two requests at the exact same moment could both pass: fine for a cost guard like this.
export async function checkSearchRateLimit(
  userId: string,
  now = new Date(),
): Promise<RateLimitResult> {
  const windowStart = new Date(now.getTime() - SEARCH_WINDOW_MINUTES * 60 * 1000);
  const recent = await db.search.findMany({
    where: { userId, createdAt: { gte: windowStart } },
    orderBy: { createdAt: "asc" },
    select: { createdAt: true },
  });
  if (recent.length < SEARCH_LIMIT) return { ok: true };

  // The oldest search in the window frees a slot when it leaves the window.
  const freesAt = recent[0].createdAt.getTime() + SEARCH_WINDOW_MINUTES * 60 * 1000;
  return { ok: false, retryInMinutes: Math.max(1, Math.ceil((freesAt - now.getTime()) / 60_000)) };
}
