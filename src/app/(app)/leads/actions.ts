"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { draftPost } from "@/lib/ai/draft";
import { approveLead, markContacted, rejectLead } from "@/lib/leads/review";
import { getCurrentUser } from "@/lib/session";
import { reviewMessageSchema } from "@/lib/validation/leads";

// Every action here is a public endpoint: each one checks the session and validates its input
// itself, even though the buttons only show up for logged-in users. None of them sends anything:
// the app only records what a person decided.

export type ActionState = { error: string | null };

const postIdSchema = z.string().min(1).max(100);

// "Regenerate draft" (or "Generate draft" when there is none yet). Always creates a NEW Draft
// row, so the earlier versions stay in the history.
export async function regenerateDraftAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await getCurrentUser();

  const postId = postIdSchema.safeParse(formData.get("postId"));
  if (!postId.success) return { error: "Invalid post" };

  const result = await draftPost(postId.data);
  if (!result.ok) return { error: "Couldn't write a draft. Please try again." };

  refresh(); // re-render the page so the new draft shows up
  return { error: null };
}

// One form, two buttons: the clicked button's name="decision" says approve or reject.
export async function reviewAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();

  const postId = postIdSchema.safeParse(formData.get("postId"));
  if (!postId.success) return { error: "Invalid post" };

  const decision = formData.get("decision");
  let result;
  if (decision === "approve") {
    const message = reviewMessageSchema.safeParse(formData.get("message"));
    if (!message.success) return { error: message.error.issues[0]?.message ?? "Invalid message" };

    result = await approveLead({
      postId: postId.data,
      userId: user.id,
      message: message.data,
      confirmedSensitive: formData.get("confirmSensitive") === "on",
    });
  } else if (decision === "reject") {
    result = await rejectLead(postId.data, user.id);
  } else {
    return { error: "Unknown action" };
  }

  if (!result.ok) return { error: result.error };
  refresh();
  return { error: null };
}

export async function markContactedAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();

  const postId = postIdSchema.safeParse(formData.get("postId"));
  if (!postId.success) return { error: "Invalid post" };

  const result = await markContacted(postId.data, user.id);
  if (!result.ok) return { error: result.error };
  refresh();
  return { error: null };
}
