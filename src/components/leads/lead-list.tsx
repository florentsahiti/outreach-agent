import { ExternalLinkIcon } from "lucide-react";

import { AnalysisBadges } from "@/components/leads/analysis-badges";
import { RegenerateDraftButton } from "@/components/leads/regenerate-draft-button";
import { Badge } from "@/components/ui/badge";
import { MIN_CONFIDENCE } from "@/lib/leads/constants";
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

// Simple list for now. Phase 7 turns this into the review queue (filters, AI badges, actions).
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
        <li key={lead.id} className="grid gap-2 px-5 py-4">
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
          <p className="line-clamp-3 text-sm leading-relaxed">{lead.text}</p>
          <div className="flex flex-wrap items-center gap-2">
            <AnalysisBadges analysis={lead.analysis} />
          </div>
          {lead.analysis?.reasoning && (
            <p className="text-xs text-muted-foreground italic">AI: {lead.analysis.reasoning}</p>
          )}
          {isRelevant(lead) && <DraftPreview lead={lead} />}
          <a
            href={lead.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            Open original post <ExternalLinkIcon className="size-3" />
          </a>
        </li>
      ))}
    </ul>
  );
}

// Same rule as relevantWhere in queries.ts: only posts that passed classification get drafts.
function isRelevant({ analysis }: LeadListItem) {
  return (
    !!analysis && !analysis.failed && analysis.isLifeEvent && analysis.confidence >= MIN_CONFIDENCE
  );
}

// The newest AI draft. Phase 7 makes it editable on the lead page; here it's read-only.
function DraftPreview({ lead }: { lead: LeadListItem }) {
  const draft = lead.drafts[0];
  const versions = lead._count.drafts;

  return (
    <div className="grid gap-2 rounded-md bg-secondary/60 px-4 py-3">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="font-medium tracking-wide uppercase">Suggested reply</span>
        {versions > 1 && <span>Version {versions}</span>}
      </div>
      {draft ? (
        <p className="text-sm leading-relaxed whitespace-pre-line">{draft.content}</p>
      ) : (
        <p className="text-sm text-muted-foreground">No draft yet.</p>
      )}
      <RegenerateDraftButton postId={lead.id} hasDraft={!!draft} />
    </div>
  );
}
