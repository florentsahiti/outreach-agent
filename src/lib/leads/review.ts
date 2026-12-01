import { LeadStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";

// The status flow, in one place:
//   NEW -> APPROVED  (a person approved the final message)
//   NEW -> REJECTED  (not worth replying to)
//   APPROVED -> CONTACTED  (the person posted the reply themselves, outside the app)
//   CONTACTED -> REPLIED  (the person answered; recorded by hand, the app can't see replies)
//   REPLIED -> WON | LOST  (became a client / booked a meeting, or not interested)
// Nothing else is allowed (no skipping steps, no going back except Undo).
export const ALLOWED_TRANSITIONS: Record<LeadStatus, LeadStatus[]> = {
  NEW: [LeadStatus.APPROVED, LeadStatus.REJECTED],
  APPROVED: [LeadStatus.CONTACTED],
  REJECTED: [],
  CONTACTED: [LeadStatus.REPLIED],
  REPLIED: [LeadStatus.WON, LeadStatus.LOST],
  WON: [],
  LOST: [],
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

type PostUpdate = Parameters<typeof db.post.updateMany>[0];

// How to undo each status: which "who/when" pair proves this user just made the change
// (the WHERE), and what to write back (the data). Pure, so it's unit tested on its own.
//   APPROVED / REJECTED -> NEW        (the approved text goes too; drafts keep the AI versions)
//   CONTACTED           -> APPROVED
//   REPLIED             -> CONTACTED
//   WON / LOST          -> REPLIED
// Approve/reject undo is itself recorded as a review (who, when). For the later steps the
// who/when pair is simply cleared, since the lead goes back to the step before.
export function undoPlan(
  from: LeadStatus,
  userId: string,
  now: Date,
): { where: PostUpdate["where"]; data: PostUpdate["data"] } | null {
  const since = { gte: new Date(now.getTime() - UNDO_WINDOW_MS) };
  switch (from) {
    case LeadStatus.APPROVED:
    case LeadStatus.REJECTED:
      return {
        where: { reviewedById: userId, reviewedAt: since },
        data: { status: LeadStatus.NEW, finalMessage: null, reviewedById: userId, reviewedAt: now },
      };
    case LeadStatus.CONTACTED:
      return {
        where: { contactedById: userId, contactedAt: since },
        data: { status: LeadStatus.APPROVED, contactedById: null, contactedAt: null },
      };
    case LeadStatus.REPLIED:
      return {
        where: { repliedById: userId, repliedAt: since },
        data: { status: LeadStatus.CONTACTED, repliedById: null, repliedAt: null },
      };
    case LeadStatus.WON:
    case LeadStatus.LOST:
      return {
        where: { closedById: userId, closedAt: since },
        data: { status: LeadStatus.REPLIED, closedById: null, closedAt: null },
      };
    default:
      return null;
  }
}

// Reverts the last status change, but only for the person who made it and only within
// UNDO_WINDOW_MS. All of that sits in the WHERE of one updateMany, so it can't race with
// another reviewer: if anything changed meanwhile, nothing matches.
export async function undoStatusChange(input: {
  postId: string;
  userId: string;
  from: LeadStatus;
  now?: Date;
}): Promise<ReviewResult> {
  const plan = undoPlan(input.from, input.userId, input.now ?? new Date());
  if (!plan) return { ok: false, error: "This change can't be undone." };

  const { count } = await db.post.updateMany({
    where: { id: input.postId, status: input.from, ...plan.where },
    data: plan.data,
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

// The person answered the reply on Bluesky / Mastodon. Recorded by hand: the app never reads
// their messages.
export async function markReplied(postId: string, userId: string): Promise<ReviewResult> {
  const lead = await getLead(postId);
  const allowed = check(lead?.status, LeadStatus.REPLIED);
  if (!allowed.ok) return allowed;

  return changeStatus(postId, LeadStatus.CONTACTED, {
    status: LeadStatus.REPLIED,
    repliedById: userId,
    repliedAt: new Date(),
  });
}

// How the conversation ended: WON (client or meeting booked) or LOST (not interested).
export async function closeLead(
  postId: string,
  userId: string,
  outcome: typeof LeadStatus.WON | typeof LeadStatus.LOST,
): Promise<ReviewResult> {
  const lead = await getLead(postId);
  const allowed = check(lead?.status, outcome);
  if (!allowed.ok) return allowed;

  return changeStatus(postId, LeadStatus.REPLIED, {
    status: outcome,
    closedById: userId,
    closedAt: new Date(),
  });
}
