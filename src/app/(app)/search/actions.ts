"use server";

import { redirect } from "next/navigation";

import { checkSearchRateLimit, SEARCH_LIMIT, SEARCH_WINDOW_MINUTES } from "@/lib/leads/rate-limit";
import { runSearch } from "@/lib/leads/search";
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
    ({ searchId } = await runSearch({ userId: user.id, ...parsed.data }));
  } catch (error) {
    console.error("[search] failed:", error);
    return { error: "The search failed. Please try again in a moment." };
  }

  // redirect() works by throwing, so it must stay outside the try/catch above.
  redirect(`/leads?search=${searchId}`);
}
