"use client";

import { CheckIcon, CopyIcon, ExternalLinkIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { markContactedAction } from "@/app/(app)/leads/actions";
import { Kbd } from "@/components/layout/kbd";
import { Notice } from "@/components/layout/page";
import { showStatusToast } from "@/components/leads/status-toast";
import { Button } from "@/components/ui/button";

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
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      toast.success("Reply copied. Paste it as a reply on the post.");
    } catch {
      toast.error("Couldn't copy. Select the text and copy it by hand.");
    }
  }

  function markContacted() {
    const formData = new FormData();
    formData.set("postId", postId);
    setError(null);
    startTransition(async () => {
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
        <Button type="button" data-shortcut="c" onClick={copy}>
          <CopyIcon aria-hidden="true" /> Copy reply
          <Kbd hint className="border-white/30 bg-white/15 text-primary-foreground">
            C
          </Kbd>
        </Button>
        <Button asChild variant="outline">
          <a href={url} target="_blank" rel="noopener noreferrer">
            <ExternalLinkIcon aria-hidden="true" /> Open original
          </a>
        </Button>
        {canMarkContacted && (
          <Button type="button" variant="outline" disabled={pending} onClick={markContacted}>
            <CheckIcon aria-hidden="true" /> {pending ? "Saving…" : "Mark as contacted"}
          </Button>
        )}
      </div>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
