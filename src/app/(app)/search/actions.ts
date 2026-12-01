"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";

import { checkSearchRateLimit, SEARCH_LIMIT, SEARCH_WINDOW_MINUTES } from "@/lib/leads/rate-limit";
import { db } from "@/lib/db";
import { STALLED_AFTER_MS } from "@/lib/leads/constants";
import { analyzeSearch, startSearch } from "@/lib/leads/search";
import { getCurrentUser } from "@/lib/session";
import { isSelectableSource } from "@/lib/sources";
import { parseKeywords, searchSchema } from "@/lib/validation/search";

export type SearchFormState = { error: string | null };

// Called by the search form. A server action is a public endpoint, so it checks the
// session and validates the input itself, even though the form already does.
export async function searchAction(
  _prev: SearchFormState,
  formData: FormData,
): Promise<SearchFormState> {
  const user = await getCurrentUser();

  const parsed = searchSchema(isSelectableSource).safeParse({
    keywords: parseKeywords(formData.getAll("keywords").map(String)),
    sources: formData.getAll("sources").map(String),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid search" };
  }

  const limit = await checkSearchRateLimit(user.id);
  if (!limit.ok) {
    return {
      error: `You've run ${SEARCH_LIMIT} searches in the last ${SEARCH_WINDOW_MINUTES} minutes. Try again in ${limit.retryInMinutes} minute${limit.retryInMinutes > 1 ? "s" : ""}.`,
    };
  }

  let searchId: string;
  try {
    // Only the fast part (fetch + save) happens before the redirect.
    ({ searchId } = await startSearch({ userId: user.id, ...parsed.data }));
  } catch (error) {
    console.error("[search] failed:", error);
    return { error: "The search failed. Please try again in a moment." };
  }

  // The slow AI part runs after the response is sent, so the person sees the results page
  // right away; it shows the progress and refreshes until the analysis is done.
  analyzeInBackground(searchId);

  // redirect() works by throwing, so it must stay outside the try/catch above.
  redirect(`/leads?search=${searchId}`);
}

// after() runs the work once the response has gone out. On a host like Vercel it still counts
// toward the route's maximum duration, but nobody waits for it.
function analyzeInBackground(searchId: string) {
  after(async () => {
    try {
      await analyzeSearch(searchId);
    } catch (error) {
      // analyzedAt stays empty, so the results page offers "Retry analysis" after a while.
      console.error(`[search] analysis of ${searchId} failed:`, error);
    }
  });
}

// "Retry analysis" on a search whose background work stopped. analyzeSearch only does what's
// still missing, so retrying is safe.
export async function retryAnalysisAction(searchId: string): Promise<{ error: string | null }> {
  await getCurrentUser();

  const id = z.string().min(1).max(100).safeParse(searchId);
  if (!id.success) return { error: "Invalid search" };

  const search = await db.search.findUnique({
    where: { id: id.data },
    select: { analyzedAt: true, createdAt: true },
  });
  if (!search) return { error: "Search not found" };
  if (search.analyzedAt) return { error: null }; // already finished meanwhile
  if (Date.now() - search.createdAt.getTime() < STALLED_AFTER_MS) {
    return { error: "This search is still being analyzed. Give it a moment." };
  }

  analyzeInBackground(id.data);
  return { error: null };
}
