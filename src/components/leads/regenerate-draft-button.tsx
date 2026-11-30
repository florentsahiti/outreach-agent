"use client";

import { RefreshCwIcon } from "lucide-react";
import { useActionState } from "react";

import { type DraftActionState, regenerateDraftAction } from "@/app/(app)/leads/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const initialState: DraftActionState = { error: null };

export function RegenerateDraftButton({ postId, hasDraft }: { postId: string; hasDraft: boolean }) {
  const [state, formAction, pending] = useActionState(regenerateDraftAction, initialState);

  return (
    <form action={formAction} className="flex items-center gap-3">
      <input type="hidden" name="postId" value={postId} />
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        <RefreshCwIcon className={cn("size-3.5", pending && "animate-spin")} />
        {pending ? "Writing..." : hasDraft ? "Regenerate draft" : "Generate draft"}
      </Button>
      {state.error && (
        <p role="alert" className="text-xs text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
