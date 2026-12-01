import { ArrowLeftIcon, ExternalLinkIcon, InfoIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AnalysisBadges } from "@/components/leads/analysis-badges";
import { ApprovedActions } from "@/components/leads/approved-actions";
import { RegenerateDraftButton } from "@/components/leads/regenerate-draft-button";
import { ReviewForm } from "@/components/leads/review-form";
import { StatusBadge } from "@/components/leads/status-badge";
import { Badge } from "@/components/ui/badge";
import { MIN_CONFIDENCE } from "@/lib/leads/constants";
import { getLead, type LeadDetail } from "@/lib/leads/queries";

export const metadata: Metadata = { title: "Review lead · Warmline" };

const dateTime = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

// /leads/[id]: the review page. The back link renders instantly; the lead streams in behind
// <Suspense>, because reading params and the database is request-time work (Cache Components).
export default function LeadPage({ params }: PageProps<"/leads/[id]">) {
  return (
    <main className="grid w-full max-w-3xl gap-4 px-4 pt-6 pb-12 sm:px-8">
      <Link
        href="/leads"
        className="flex w-fit items-center gap-1 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> All leads
      </Link>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-muted" />}>
        <LeadReview params={params} />
      </Suspense>
    </main>
  );
}

async function LeadReview({ params }: Pick<PageProps<"/leads/[id]">, "params">) {
  const { id } = await params;
  const lead = await getLead(id);
  if (!lead) notFound();

  return (
    <>
      <OriginalPost lead={lead} />
      <AiAnalysis lead={lead} />
      <Review lead={lead} />
    </>
  );
}

function OriginalPost({ lead }: { lead: LeadDetail }) {
  return (
    <section className="grid gap-4 rounded-lg border bg-card p-4 sm:px-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="font-medium">{lead.authorName ?? lead.authorHandle}</span>
        <span className="font-mono text-xs text-muted-foreground">@{lead.authorHandle}</span>
        <Badge variant="outline" className="text-xs font-normal capitalize">
          {lead.source}
        </Badge>
        <span className="ml-auto text-xs text-muted-foreground">
          {dateTime.format(lead.postedAt)}
        </span>
      </div>
      <p className="leading-relaxed whitespace-pre-line">{lead.text}</p>
      <a
        href={lead.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex w-fit items-center gap-1 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        Open original post <ExternalLinkIcon className="size-3.5" />
      </a>
    </section>
  );
}

function AiAnalysis({ lead }: { lead: LeadDetail }) {
  const { analysis } = lead;
  return (
    <section className="grid gap-3">
      <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        AI analysis
      </h2>
      <div className="flex flex-wrap items-center gap-2">
        <AnalysisBadges analysis={analysis} />
      </div>
      {analysis?.reasoning && <p className="text-sm text-muted-foreground">{analysis.reasoning}</p>}
      {analysis && !analysis.failed && (
        <p className="font-mono text-xs text-muted-foreground">Model: {analysis.model}</p>
      )}
    </section>
  );
}

function Review({ lead }: { lead: LeadDetail }) {
  const draft = lead.drafts[0];
  const sensitive = lead.analysis?.sensitive ?? false;
  // Only posts that passed classification get AI drafts (same rule as relevantWhere).
  const canDraft =
    !!lead.analysis &&
    !lead.analysis.failed &&
    lead.analysis.isLifeEvent &&
    lead.analysis.confidence >= MIN_CONFIDENCE;

  return (
    <section className="grid gap-5 rounded-lg border bg-card p-4 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold">Review</h2>
        <StatusBadge status={lead.status} />
      </div>

      {lead.status === "NEW" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
            <span>
              {draft
                ? `AI draft, version ${lead.drafts.length} (${draft.model}). Edit it before approving.`
                : canDraft
                  ? "No AI draft yet."
                  : "The AI didn't mark this as a life event, so there is no draft. You can still write one."}
            </span>
            {canDraft && <RegenerateDraftButton postId={lead.id} hasDraft={!!draft} />}
          </div>
          <ReviewForm
            key={draft?.id ?? "empty"}
            postId={lead.id}
            draft={draft?.content ?? ""}
            sensitive={sensitive}
          />
        </>
      )}

      {(lead.status === "APPROVED" || lead.status === "CONTACTED") && lead.finalMessage && (
        <>
          <p className="rounded-md bg-secondary/60 px-4 py-3 leading-relaxed whitespace-pre-line">
            {lead.finalMessage}
          </p>
          <ApprovedActions
            postId={lead.id}
            url={lead.url}
            message={lead.finalMessage}
            canMarkContacted={lead.status === "APPROVED"}
          />
        </>
      )}

      <AuditTrail lead={lead} />

      <p className="flex items-center gap-2 border-t pt-4 text-xs text-muted-foreground">
        <InfoIcon className="size-3.5 shrink-0" />
        Messages are never sent automatically. Copy it and reply yourself.
      </p>

      {lead.drafts.length > 1 && <DraftHistory lead={lead} />}
    </section>
  );
}

// Who did what, and when (reviewedBy/At and contactedBy/At on the Post).
function AuditTrail({ lead }: { lead: LeadDetail }) {
  const reviewer = lead.reviewedBy?.email ?? "a deleted user";
  const lines: string[] = [];
  if (lead.reviewedAt && (lead.status === "APPROVED" || lead.status === "CONTACTED")) {
    lines.push(`Approved by ${reviewer} at ${dateTime.format(lead.reviewedAt)}`);
  }
  if (lead.reviewedAt && lead.status === "REJECTED") {
    lines.push(`Rejected by ${reviewer} at ${dateTime.format(lead.reviewedAt)}`);
  }
  if (lead.contactedAt) {
    const who = lead.contactedBy?.email ?? "a deleted user";
    lines.push(`Marked as contacted by ${who} at ${dateTime.format(lead.contactedAt)}`);
  }
  if (lines.length === 0) return null;

  return (
    <ul className="grid gap-1 text-sm text-muted-foreground">
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}

function DraftHistory({ lead }: { lead: LeadDetail }) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-muted-foreground">
        Earlier AI drafts ({lead.drafts.length - 1})
      </summary>
      <ol className="mt-3 grid gap-3">
        {lead.drafts.slice(1).map((draft, i) => (
          <li key={draft.id} className="grid gap-1 rounded-md border px-4 py-3">
            <span className="font-mono text-xs text-muted-foreground">
              Version {lead.drafts.length - 1 - i} · {dateTime.format(draft.createdAt)}
            </span>
            <p className="leading-relaxed text-muted-foreground">{draft.content}</p>
          </li>
        ))}
      </ol>
    </details>
  );
}
