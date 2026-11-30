import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";

import { AnalysisBadges } from "@/components/leads/analysis-badges";
import { StatusBadge } from "@/components/leads/status-badge";
import { Badge } from "@/components/ui/badge";
import type { LeadListItem } from "@/lib/leads/queries";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

type LeadListProps = {
  leads: LeadListItem[];
  emptyMessage?: string;
};

// The review queue: one row per post, each opening the review page.
export function LeadList({
  leads,
  emptyMessage = "No posts here yet. Run a search to find some.",
}: LeadListProps) {
  if (leads.length === 0) {
    return (
      <p className="rounded-lg border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className="divide-y rounded-lg border bg-card">
      {leads.map((lead) => (
        <li key={lead.id}>
          <Link
            href={`/leads/${lead.id}`}
            className="group grid gap-2 px-5 py-4 transition-colors hover:bg-secondary/50"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="font-medium">{lead.authorName ?? lead.authorHandle}</span>
              <span className="font-mono text-xs text-muted-foreground">@{lead.authorHandle}</span>
              <Badge variant="outline" className="text-xs font-normal capitalize">
                {lead.source}
              </Badge>
              <span className="ml-auto text-xs text-muted-foreground">
                {dateFormat.format(lead.postedAt)}
              </span>
            </div>
            <p className="line-clamp-2 text-sm leading-relaxed">{lead.text}</p>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={lead.status} />
              <AnalysisBadges analysis={lead.analysis} />
              <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground group-hover:text-foreground">
                {lead._count.drafts > 0 ? "Draft ready" : "Review"}
                <ChevronRightIcon className="size-3.5" />
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
