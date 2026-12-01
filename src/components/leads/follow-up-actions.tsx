"use client";

import { MessageCircleReplyIcon, ThumbsDownIcon, TrophyIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { type ActionState, closeLeadAction, markRepliedAction } from "@/app/(app)/leads/actions";
import { Notice } from "@/components/layout/page";
import { useLeadStatus } from "@/components/leads/lead-status";
import { showStatusToast } from "@/components/leads/status-toast";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { LeadStatus } from "@/generated/prisma/enums";

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

// What happened after the reply was sent. The app can't see answers on Bluesky / Mastodon, so
// the agent records them by hand:
//   Contacted -> "They replied"
//   Replied   -> "Won" or "Not interested"
// Each step shows a toast with Undo, like approve and reject.
export function FollowUpActions({ postId, status }: { postId: string; status: LeadStatus }) {
  const router = useRouter();
  const { setOptimistic } = useLeadStatus();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Which button was clicked, so only that one shows the spinner.
  const [busy, setBusy] = useState<LeadStatus | null>(null);

  function run(target: LeadStatus, action: Action, extra: Record<string, string> = {}) {
    const formData = new FormData();
    formData.set("postId", postId);
    for (const [key, value] of Object.entries(extra)) formData.set(key, value);
    setError(null);
    setBusy(target);
    startTransition(async () => {
      setOptimistic({ status: target }); // shown at once, undone if the server refuses
      const result = await action({ error: null }, formData);
      setBusy(null);
      if (result.error || !result.changed) {
        setError(result.error ?? "Something went wrong. Please try again.");
        return;
      }
      showStatusToast(router, postId, result.changed);
    });
  }

  if (status !== LeadStatus.CONTACTED && status !== LeadStatus.REPLIED) return null;

  return (
    <div className="flex flex-col gap-2.5 border-t pt-4">
      <p className="text-[13px] font-medium">
        {status === LeadStatus.CONTACTED ? "Did they answer?" : "How did it end?"}
      </p>
      <div className="flex flex-wrap gap-2">
        {status === LeadStatus.CONTACTED ? (
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => run(LeadStatus.REPLIED, markRepliedAction)}
          >
            {busy ? <Spinner /> : <MessageCircleReplyIcon aria-hidden="true" />}
            {busy ? "Saving…" : "They replied"}
          </Button>
        ) : (
          <>
            <Button
              type="button"
              disabled={pending}
              onClick={() => run(LeadStatus.WON, closeLeadAction, { outcome: LeadStatus.WON })}
            >
              {busy === LeadStatus.WON ? <Spinner /> : <TrophyIcon aria-hidden="true" />} Won
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => run(LeadStatus.LOST, closeLeadAction, { outcome: LeadStatus.LOST })}
            >
              {busy === LeadStatus.LOST ? <Spinner /> : <ThumbsDownIcon aria-hidden="true" />} Not
              interested
            </Button>
          </>
        )}
      </div>
      {status === LeadStatus.REPLIED && (
        <p className="text-xs text-muted-foreground">
          Won means they became a client or booked a meeting.
        </p>
      )}
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
