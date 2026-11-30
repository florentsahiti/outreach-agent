"use client";

import { CheckIcon, CopyIcon, ExternalLinkIcon } from "lucide-react";
import { useActionState } from "react";
import { toast } from "sonner";

import { type ActionState, markContactedAction } from "@/app/(app)/leads/actions";
import { Button } from "@/components/ui/button";

const initialState: ActionState = { error: null };

type ApprovedActionsProps = {
  postId: string;
  url: string;
  message: string;
  canMarkContacted: boolean;
};

// After approval the app only helps a person do it themselves: copy the text, open the post,
// and record that they replied. There is deliberately no "send" anywhere.
export function ApprovedActions({ postId, url, message, canMarkContacted }: ApprovedActionsProps) {
  const [state, formAction, pending] = useActionState(markContactedAction, initialState);

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      toast.success("Message copied. Paste it as a reply on the post.");
    } catch {
      toast.error("Couldn't copy. Select the text and copy it by hand.");
    }
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={copy}>
          <CopyIcon className="size-4" /> Copy message
        </Button>
        <Button asChild variant="outline">
          <a href={url} target="_blank" rel="noopener noreferrer">
            Open post <ExternalLinkIcon className="size-4" />
          </a>
        </Button>
        {canMarkContacted && (
          <form action={formAction}>
            <input type="hidden" name="postId" value={postId} />
            <Button type="submit" variant="outline" disabled={pending}>
              <CheckIcon className="size-4" /> {pending ? "Saving..." : "Mark as contacted"}
            </Button>
          </form>
        )}
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
    </div>
  );
}
