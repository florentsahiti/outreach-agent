"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

// The "something went wrong" screen, shared by the error boundaries (app/error.tsx and
// app/(app)/error.tsx). In production the message is generic: Next hides server error details
// from the browser and gives a digest instead, to find the matching server log.
export function ErrorState({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto grid w-full max-w-xl flex-1 content-center gap-4 px-6 py-24 text-center">
      <h1 className="text-xl font-semibold tracking-[-0.01em]">Something went wrong</h1>
      <p className="text-sm text-muted-foreground">
        The page couldn&apos;t load. This is usually temporary, so try again in a moment.
      </p>
      {digest && <p className="font-mono text-xs text-muted-foreground">Reference: {digest}</p>}
      <div>
        <Button onClick={() => retry()}>Try again</Button>
      </div>
    </main>
  );
}
