"use client";

import { CheckIcon, CopyIcon, ExternalLinkIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { markContactedAction } from "@/app/(app)/leads/actions";
import { Kbd } from "@/components/layout/kbd";
import { Notice } from "@/components/layout/page";
import { useLeadStatus } from "@/components/leads/lead-status";
import { showStatusToast } from "@/components/leads/status-toast";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

type ApprovedActionsProps = {
  postId: string;
  url: string;
  message: string;
  canMarkContacted: boolean;
};

// After approval the app only helps a person do it themselves: copy the text, open the post,
// and record that they replied. There is deliberately no "send" anywhere.
export function ApprovedActions({ postId, url, message, canMarkContacted }: ApprovedActionsProps) {
  const router = useRouter();
  const { setOptimistic } = useLeadStatus();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Returns whether the reply is on the clipboard (it can fail, e.g. without permission).
  async function copy(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(message);
      return true;
    } catch {
      toast.error("Couldn't copy. Select the text and copy it by hand.");
      return false;
    }
  }

  // The main step: copy the reply, then open the post so the agent only has to click Reply
  // there and paste. Copy goes first: it needs this page to have focus, and opening a tab
  // takes the focus away. The tab still opens even if copying failed.
  async function copyAndOpen() {
    const copied = await copy();
    window.open(url, "_blank", "noopener,noreferrer");
    if (copied) toast.success("Reply copied. Click Reply on the post and paste it.");
  }

  function markContacted() {
    const formData = new FormData();
    formData.set("postId", postId);
    setError(null);
    startTransition(async () => {
      setOptimistic({ status: "CONTACTED" }); // shown at once, undone if the server refuses
      const result = await markContactedAction({ error: null }, formData);
      if (result.error || !result.changed) {
        setError(result.error ?? "Something went wrong. Please try again.");
        return;
      }
      showStatusToast(router, postId, result.changed);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={copyAndOpen}>
          <ExternalLinkIcon aria-hidden="true" /> Copy &amp; open post
        </Button>
        {/* Backup: copy only (the post panel above has its own "Open original"). */}
        <Button
          type="button"
          variant="outline"
          data-shortcut="c"
          onClick={async () => {
            if (await copy()) toast.success("Reply copied.");
          }}
        >
          <CopyIcon aria-hidden="true" /> Copy reply
          <Kbd hint>C</Kbd>
        </Button>
        {canMarkContacted && (
          <Button type="button" variant="outline" disabled={pending} onClick={markContacted}>
            {pending ? <Spinner /> : <CheckIcon aria-hidden="true" />}
            {pending ? "Saving…" : "Mark as contacted"}
          </Button>
        )}
      </div>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
