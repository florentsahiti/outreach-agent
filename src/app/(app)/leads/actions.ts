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

// Runs the database part of an action. An unexpected error (database down...) becomes a message
// next to the button instead of crashing the page. getCurrentUser() stays OUTSIDE this on
// purpose: its redirect to /login works by throwing, and must not be caught.
async function attempt(label: string, work: () => Promise<ActionState>): Promise<ActionState> {
  try {
    const state = await work();
    if (!state.error) refresh(); // re-render the page with the new data
    return state;
  } catch (error) {
    console.error(`[leads] ${label} failed:`, error);
    return { error: "Something went wrong. Please try again." };
  }
}

// "Regenerate draft" (or "Generate draft" when there is none yet). Always creates a NEW Draft
// row, so the earlier versions stay in the history.
export async function regenerateDraftAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await getCurrentUser();

  const postId = postIdSchema.safeParse(formData.get("postId"));
  if (!postId.success) return { error: "Invalid post" };

  return attempt("regenerate draft", async () => {
    const result = await draftPost(postId.data);
    return { error: result.ok ? null : "Couldn't write a draft. Please try again." };
  });
}

// One form, two buttons: the clicked button's name="decision" says approve or reject.
export async function reviewAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();

  const postId = postIdSchema.safeParse(formData.get("postId"));
  if (!postId.success) return { error: "Invalid post" };

  const decision = formData.get("decision");
  if (decision === "approve") {
    const message = reviewMessageSchema.safeParse(formData.get("message"));
    if (!message.success) return { error: message.error.issues[0]?.message ?? "Invalid message" };

    return attempt("approve", async () => {
      const result = await approveLead({
        postId: postId.data,
        userId: user.id,
        message: message.data,
        confirmedSensitive: formData.get("confirmSensitive") === "on",
      });
      return { error: result.ok ? null : result.error };
    });
  }
  if (decision === "reject") {
    return attempt("reject", async () => {
      const result = await rejectLead(postId.data, user.id);
      return { error: result.ok ? null : result.error };
    });
  }
  return { error: "Unknown action" };
}

export async function markContactedAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();

  const postId = postIdSchema.safeParse(formData.get("postId"));
  if (!postId.success) return { error: "Invalid post" };

  return attempt("mark contacted", async () => {
    const result = await markContacted(postId.data, user.id);
    return { error: result.ok ? null : result.error };
  });
}
