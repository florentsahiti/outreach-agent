import { LeadStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";

// The status flow, in one place:
//   NEW -> APPROVED  (a person approved the final message)
//   NEW -> REJECTED  (not worth replying to)
//   APPROVED -> CONTACTED  (the person posted the reply themselves, outside the app)
// Nothing else is allowed: you can't approve a rejected lead or "un-contact" one.
export const ALLOWED_TRANSITIONS: Record<LeadStatus, LeadStatus[]> = {
  NEW: [LeadStatus.APPROVED, LeadStatus.REJECTED],
  APPROVED: [LeadStatus.CONTACTED],
  REJECTED: [],
  CONTACTED: [],
};

type ReviewResult = { ok: true } | { ok: false; error: string };

// updateMany with the expected current status in the WHERE: if someone else changed the lead a
// moment ago, nothing matches and we report it, instead of silently overwriting their decision.
async function changeStatus(
  postId: string,
  from: LeadStatus,
  data: Parameters<typeof db.post.updateMany>[0]["data"],
): Promise<ReviewResult> {
  const { count } = await db.post.updateMany({ where: { id: postId, status: from }, data });
  return count === 1
    ? { ok: true }
    : { ok: false, error: "This lead was changed by someone else. Reload the page." };
}

async function getLead(postId: string) {
  return db.post.findUnique({
    where: { id: postId },
    select: { status: true, analysis: { select: { sensitive: true } } },
  });
}

function check(status: LeadStatus | undefined, to: LeadStatus): ReviewResult {
  if (!status) return { ok: false, error: "Lead not found" };
  if (!ALLOWED_TRANSITIONS[status].includes(to)) {
    return {
      ok: false,
      error: `A ${status.toLowerCase()} lead can't be set to ${to.toLowerCase()}`,
    };
  }
  return { ok: true };
}

export async function approveLead(input: {
  postId: string;
  userId: string;
  message: string;
  confirmedSensitive: boolean;
}): Promise<ReviewResult> {
  const lead = await getLead(input.postId);
  const allowed = check(lead?.status, LeadStatus.APPROVED);
  if (!allowed.ok) return allowed;

  // Checked on the server too, not only by the disabled button in the browser.
  if (lead?.analysis?.sensitive && !input.confirmedSensitive) {
    return { ok: false, error: "Confirm the sensitive-post warning before approving." };
  }

  return changeStatus(input.postId, LeadStatus.NEW, {
    status: LeadStatus.APPROVED,
    finalMessage: input.message,
    reviewedById: input.userId,
    reviewedAt: new Date(),
  });
}

export async function rejectLead(postId: string, userId: string): Promise<ReviewResult> {
  const lead = await getLead(postId);
  const allowed = check(lead?.status, LeadStatus.REJECTED);
  if (!allowed.ok) return allowed;

  return changeStatus(postId, LeadStatus.NEW, {
    status: LeadStatus.REJECTED,
    reviewedById: userId,
    reviewedAt: new Date(),
  });
}

// How long after a status change its author can still undo it (the toast's "Undo" button).
export const UNDO_WINDOW_MS = 60_000;

// What each undo goes back to. Approve and reject return to NEW; contacted returns to APPROVED.
const UNDO_TO: Partial<Record<LeadStatus, LeadStatus>> = {
  APPROVED: LeadStatus.NEW,
  REJECTED: LeadStatus.NEW,
  CONTACTED: LeadStatus.APPROVED,
};

// Reverts the last status change, but only for the person who made it and only within
// UNDO_WINDOW_MS. All of that sits in the WHERE of one updateMany, so it can't race with
// another reviewer: if anything changed meanwhile, nothing matches.
// The undo is itself a status change, so it records who did it and when (reviewedBy/At).
export async function undoStatusChange(input: {
  postId: string;
  userId: string;
  from: LeadStatus;
  now?: Date;
}): Promise<ReviewResult> {
  const to = UNDO_TO[input.from];
  if (!to) return { ok: false, error: "This change can't be undone." };

  const now = input.now ?? new Date();
  const since = new Date(now.getTime() - UNDO_WINDOW_MS);
  const where =
    input.from === LeadStatus.CONTACTED
      ? { contactedById: input.userId, contactedAt: { gte: since } }
      : { reviewedById: input.userId, reviewedAt: { gte: since } };
  const data =
    input.from === LeadStatus.CONTACTED
      ? { status: to, contactedById: null, contactedAt: null }
      : // Back to NEW: the approved text goes too, the draft history keeps the AI versions.
        { status: to, finalMessage: null, reviewedById: input.userId, reviewedAt: now };

  const { count } = await db.post.updateMany({
    where: { id: input.postId, status: input.from, ...where },
    data,
  });
  return count === 1
    ? { ok: true }
    : { ok: false, error: "Too late to undo, or someone else changed this lead." };
}

export async function markContacted(postId: string, userId: string): Promise<ReviewResult> {
  const lead = await getLead(postId);
  const allowed = check(lead?.status, LeadStatus.CONTACTED);
  if (!allowed.ok) return allowed;

  // Separate columns, so "Approved by" stays visible after contacting.
  return changeStatus(postId, LeadStatus.APPROVED, {
    status: LeadStatus.CONTACTED,
    contactedById: userId,
    contactedAt: new Date(),
  });
}
