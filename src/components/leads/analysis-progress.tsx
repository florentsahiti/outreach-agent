"use client";

import { RotateCwIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { retryAnalysisAction } from "@/app/(app)/search/actions";
import { Notice } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { pluralize } from "@/lib/format";

const REFRESH_EVERY_MS = 3000;

// Shown on a search's results while the AI works in the background. It re-reads the page
// every few seconds (router.refresh() re-runs the server components, no API needed), so new
// classifications and drafts appear as they're saved. Stops once the server says it's done.
// If the work stalled (server restart, time limit), it offers a retry instead.
export function AnalysisProgress({
  searchId,
  total,
  analyzed,
  drafted,
  stalled,
}: {
  searchId: string;
  total: number;
  analyzed: number;
  drafted: number;
  stalled: boolean;
}) {
  const router = useRouter();
  const [retrying, startRetry] = useTransition();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (stalled) return;
    const timer = setInterval(() => router.refresh(), REFRESH_EVERY_MS);
    // Also runs when Next hides this page after navigating away, so polling stops then.
    return () => clearInterval(timer);
  }, [router, stalled]);

  if (stalled) {
    return (
      <Notice tone="warning" className="flex flex-wrap items-center gap-3">
        <span>
          The AI analysis stopped before finishing ({analyzed} of {total} posts done).
        </span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={retrying}
          onClick={() =>
            startRetry(async () => {
              const result = await retryAnalysisAction(searchId);
              setError(result.error);
              router.refresh();
            })
          }
        >
          {retrying ? <Spinner /> : <RotateCwIcon aria-hidden="true" />}
          Retry analysis
        </Button>
        {error && <span className="w-full text-destructive">{error}</span>}
      </Notice>
    );
  }

  const percent = total > 0 ? Math.round((analyzed / total) * 100) : 0;
  return (
    <div
      role="status"
      className="flex flex-col gap-2 rounded-md border border-tint-border bg-tint px-3 py-2.5 text-[13px] text-primary"
    >
      <p className="flex items-center gap-2">
        <Spinner className="size-3.5" />
        <span>
          <span className="font-medium">
            {analyzed < total ? "Analyzing posts with AI" : "Writing reply drafts"}
          </span>{" "}
          · {analyzed} of {total} analyzed · {pluralize(drafted, "draft")} written
        </span>
      </p>
      <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-primary/15">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="text-xs text-primary/80">
        You can start reviewing the posts below already; they update as the AI finishes.
      </p>
    </div>
  );
}
