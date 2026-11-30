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
