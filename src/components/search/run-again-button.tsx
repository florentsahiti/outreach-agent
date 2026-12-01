"use client";

import { RotateCwIcon } from "lucide-react";
import { useActionState, useEffect } from "react";
import { toast } from "sonner";

import { searchAction, type SearchFormState } from "@/app/(app)/search/actions";
import { useElapsedSeconds } from "@/components/search/search-progress";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

const initialState: SearchFormState = { error: null };

// Runs a past search again with the same keywords and sources. It posts to the same server
// action as the search form (so the session check, validation and rate limit all apply), and
// on success that action redirects to the new results.
export function RunAgainButton({ keywords, sources }: { keywords: string[]; sources: string[] }) {
  const [state, formAction, pending] = useActionState(searchAction, initialState);
  const seconds = useElapsedSeconds(pending);

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction}>
      {keywords.map((keyword) => (
        <input key={keyword} type="hidden" name="keywords" value={keyword} />
      ))}
      {sources.map((source) => (
        <input key={source} type="hidden" name="sources" value={source} />
      ))}
      <Button
        type="submit"
        variant="ghost"
        size="sm"
        disabled={pending}
        className="h-7 px-2 text-[13px]"
      >
        {pending ? <Spinner /> : <RotateCwIcon aria-hidden="true" />}
        {pending ? `Searching… ${seconds}s` : "Run again"}
      </Button>
    </form>
  );
}
