import Link from "next/link";

import { EventBadge } from "@/components/leads/analysis-badges";
import { formatAge } from "@/lib/format";
import type { QueueItem } from "@/lib/leads/queries";
import { cn } from "@/lib/utils";

// The left column of the review page: every lead still waiting for a person. The one being
// reviewed is highlighted, so you always see where you are and what's next.
export function ReviewQueue({
  items,
  currentId,
  now,
}: {
  items: QueueItem[];
  currentId: string;
  now: Date;
}) {
  if (items.length === 0) {
    return <p className="px-4 py-6 text-[13px] text-muted-foreground">Queue is clear.</p>;
  }
  return (
    <ol className="flex flex-col">
      {items.map((item) => {
        const current = item.id === currentId;
        const name = item.authorName?.trim() || item.authorHandle;
        return (
          <li key={item.id}>
            <Link
              href={`/leads/${item.id}`}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex flex-col gap-1 border-b border-l-2 px-3.5 py-2.5 transition-colors duration-100",
                current ? "border-l-primary bg-tint" : "border-l-transparent hover:bg-subtle",
              )}
            >
              <span className="flex items-baseline gap-2">
                <span className="truncate text-[13px] font-semibold">{name}</span>
                <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">
                  {formatAge(item.postedAt, now)}
                </span>
              </span>
              <span className="line-clamp-2 text-xs leading-[17px] text-foreground-soft">
                {item.text}
              </span>
              {item.analysis && !item.analysis.failed && (
                <span className="pt-0.5">
                  <EventBadge eventType={item.analysis.eventType} />
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
