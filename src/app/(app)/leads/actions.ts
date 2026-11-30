"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { draftPost } from "@/lib/ai/draft";
import { getCurrentUser } from "@/lib/session";

export type DraftActionState = { error: string | null };

// "Regenerate draft" (or "Generate draft" when there is none yet). Always creates a NEW Draft
// row, so the earlier versions stay in the history. A server action is a public endpoint,
// so it checks the session and validates the id itself.
export async function regenerateDraftAction(
  _prev: DraftActionState,
  formData: FormData,
): Promise<DraftActionState> {
  await getCurrentUser();

  const postId = z.string().min(1).max(100).safeParse(formData.get("postId"));
  if (!postId.success) return { error: "Invalid post" };

  const result = await draftPost(postId.data);
  if (!result.ok) return { error: "Couldn't write a draft. Please try again." };

  refresh(); // re-render the page so the new draft shows up
  return { error: null };
}
