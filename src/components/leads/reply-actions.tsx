"use client";

import { ApprovedActions } from "@/components/leads/approved-actions";
import { FollowUpActions } from "@/components/leads/follow-up-actions";
import { useLeadStatus } from "@/components/leads/lead-status";
import { ReviewForm } from "@/components/leads/review-form";
import type { LeadStatus } from "@/generated/prisma/enums";
import { withSignOff } from "@/lib/leads/sign-off";

type ReplyActionsProps = {
  postId: string;
  url: string;
  serverStatus: LeadStatus; // the status the server rendered (not the optimistic one)
  draft: { id: string; content: string } | null;
  sensitive: boolean;
  canDraft: boolean;
  nextHref: string;
  reviewerName: string; // the logged-in person, who signs the draft ("— Ana")
};

// The part of the reply panel that changes with the status: the review form while NEW, then
// the approved reply with Copy / Mark as contacted / They replied / Won. It follows the
// optimistic status from LeadStatusProvider, so a click shows the next step immediately.
export function ReplyActions({
  postId,
  url,
  serverStatus,
  draft,
  sensitive,
  canDraft,
  nextHref,
  reviewerName,
}: ReplyActionsProps) {
  const { status, finalMessage } = useLeadStatus().state;

  return (
    <>
      {/* Kept mounted (just hidden) while an approve/reject is being confirmed: if the server
          refuses, the form comes back with the person's edits and the error. */}
      {serverStatus === "NEW" && (
        <div hidden={status !== "NEW"}>
          <ReviewForm
            key={draft?.id ?? "empty"}
            postId={postId}
            draft={withSignOff(draft?.content ?? "", reviewerName)}
            sensitive={sensitive}
            canDraft={canDraft}
            hasDraft={!!draft}
            nextHref={nextHref}
          />
        </div>
      )}

      {/* Approved and every step after it: the reply that was (or will be) posted. */}
      {status !== "NEW" && status !== "REJECTED" && finalMessage && (
        <>
          <p className="rounded-md border bg-subtle px-3.5 py-3 text-sm leading-relaxed whitespace-pre-line">
            {finalMessage}
          </p>
          {(status === "APPROVED" || status === "CONTACTED") && (
            <ApprovedActions
              postId={postId}
              url={url}
              message={finalMessage}
              canMarkContacted={status === "APPROVED"}
            />
          )}
          <FollowUpActions postId={postId} status={status} />
          {status === "WON" && (
            <p className="text-[13px] font-medium text-success-foreground">
              Won: they became a client or booked a meeting.
            </p>
          )}
          {status === "LOST" && (
            <p className="text-[13px] text-muted-foreground">
              They replied, but weren&apos;t interested.
            </p>
          )}
        </>
      )}

      {status === "REJECTED" && (
        <p className="text-[13px] text-muted-foreground">Rejected: no reply for this post.</p>
      )}
    </>
  );
}
