"use client";

import { useEffect, useState } from "react";

// Seconds since `active` became true; resets to 0 when it turns false.
export function useElapsedSeconds(active: boolean) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!active) return;
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => {
      clearInterval(timer);
      setSeconds(0);
    };
  }, [active]);
  return seconds;
}

// Shown while a search runs (it takes up to a minute). The server doesn't report progress
// step by step, so this says what's happening overall and how long it's been, instead of
// pretending to know which step it's on.
export function SearchProgress({ active }: { active: boolean }) {
  const seconds = useElapsedSeconds(active);
  if (!active) return null;
  return (
    <div
      role="status"
      className="flex flex-col gap-2 rounded-md border border-tint-border bg-tint px-3 py-2.5"
    >
      <p className="text-[13px] text-primary">
        <span className="font-medium">Searching…</span> Finding public posts, classifying them with
        AI and drafting replies. Usually under a minute.
        <span className="ml-2 font-mono text-xs tabular-nums">{seconds}s</span>
      </p>
      <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-primary/15">
        <div className="h-full w-1/3 animate-[search-progress_1.4s_ease-in-out_infinite] rounded-full bg-primary motion-reduce:animate-none" />
      </div>
    </div>
  );
}
