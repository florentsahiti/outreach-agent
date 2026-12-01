import Link from "next/link";

import { cn } from "@/lib/utils";

// The "W" mark and the product name. `tagline` is the small gray text after it.
// `compact` hides the name on phones, where the app's top bar has no room for it.
export function Brand({
  href = "/",
  tagline,
  compact = false,
}: {
  href?: string;
  tagline?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label="Warmline"
      className="flex shrink-0 items-center gap-2 px-2 py-0.5"
    >
      <span
        aria-hidden="true"
        className="inline-flex size-[22px] shrink-0 items-center justify-center rounded-[5px] bg-primary text-xs font-bold text-primary-foreground"
      >
        W
      </span>
      <span className={cn("text-sm font-bold text-foreground", compact && "hidden md:inline")}>
        Warmline
      </span>
      {tagline && (
        <span className="hidden truncate text-[13px] text-muted-foreground sm:inline">
          {tagline}
        </span>
      )}
    </Link>
  );
}

// Round initials badge, used for the logged-in user and for post authors.
export function Initials({ text, className }: { text: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-full border bg-secondary text-[10px] font-semibold text-foreground-soft",
        className,
      )}
    >
      {text}
    </span>
  );
}
