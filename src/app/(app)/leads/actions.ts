"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { draftPost } from "@/lib/ai/draft";
import { LeadStatus } from "@/generated/prisma/enums";
import {
  approveLead,
  closeLead,
  markContacted,
  markReplied,
  rejectLead,
  undoStatusChange,
} from "@/lib/leads/review";
import { getCurrentUser } from "@/lib/session";
import { reviewMessageSchema } from "@/lib/validation/leads";

// Every action here is a public endpoint: each one checks the session and validates its input
// itself, even though the buttons only show up for logged-in users. None of them sends anything:
// the app only records what a person decided.

// `changed` is the status the lead now has, so the page can say "Lead approved" with an Undo.
export type ActionState = { error: string | null; changed?: LeadStatus };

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
      return result.ok ? { error: null, changed: LeadStatus.APPROVED } : { error: result.error };
    });
  }
  if (decision === "reject") {
    return attempt("reject", async () => {
      const result = await rejectLead(postId.data, user.id);
      return result.ok ? { error: null, changed: LeadStatus.REJECTED } : { error: result.error };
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
    return result.ok ? { error: null, changed: LeadStatus.CONTACTED } : { error: result.error };
  });
}

// "They replied" on a contacted lead.
export async function markRepliedAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();

  const postId = postIdSchema.safeParse(formData.get("postId"));
  if (!postId.success) return { error: "Invalid post" };

  return attempt("mark replied", async () => {
    const result = await markReplied(postId.data, user.id);
    return result.ok ? { error: null, changed: LeadStatus.REPLIED } : { error: result.error };
  });
}

const outcomeSchema = z.enum([LeadStatus.WON, LeadStatus.LOST]);

// "Won" or "Not interested" on a lead that replied. One action, the outcome comes with it.
export async function closeLeadAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();

  const postId = postIdSchema.safeParse(formData.get("postId"));
  const outcome = outcomeSchema.safeParse(formData.get("outcome"));
  if (!postId.success || !outcome.success) return { error: "Invalid request" };

  return attempt("close lead", async () => {
    const result = await closeLead(postId.data, user.id, outcome.data);
    return result.ok ? { error: null, changed: outcome.data } : { error: result.error };
  });
}

const statusSchema = z.enum(LeadStatus);

// The "Undo" button in the toast. The rules (same person, within a minute, nothing changed
// since) are checked in undoStatusChange, on the server.
export async function undoAction(postId: string, from: LeadStatus): Promise<ActionState> {
  const user = await getCurrentUser();

  const id = postIdSchema.safeParse(postId);
  const status = statusSchema.safeParse(from);
  if (!id.success || !status.success) return { error: "Invalid request" };

  return attempt("undo", async () => {
    const result = await undoStatusChange({ postId: id.data, userId: user.id, from: status.data });
    return { error: result.ok ? null : result.error };
  });
}
