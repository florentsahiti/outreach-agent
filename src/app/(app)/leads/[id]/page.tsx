import { ChevronLeftIcon, ChevronRightIcon, ExternalLinkIcon, InfoIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Initials } from "@/components/layout/brand";
import { Notice, Panel } from "@/components/layout/page";
import {
  AnalysisBadges,
  ConfidencePill,
  EventBadge,
  SensitiveBadge,
} from "@/components/leads/analysis-badges";
import { LeadStatusProvider, LiveStatusBadge } from "@/components/leads/lead-status";
import { ReplyActions } from "@/components/leads/reply-actions";
import { ReviewQueue } from "@/components/leads/review-queue";
import { ReviewShortcuts } from "@/components/leads/review-shortcuts";
import { Button } from "@/components/ui/button";
import { formatAgo, initialsOf } from "@/lib/format";
import { MIN_CONFIDENCE } from "@/lib/leads/constants";
import {
  getLead,
  getPriorContact,
  type LeadDetail,
  listReviewQueue,
  type PriorContact,
  type QueueItem,
} from "@/lib/leads/queries";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Review lead · Warmline" };

// Shown in UTC so every reviewer (and the server on Vercel) agrees on the time.
const dateTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

const SOURCE_LABELS: Record<string, string> = {
  bluesky: "Bluesky",
  mastodon: "Mastodon",
  sample: "Sample",
};

// /leads/[id]: the review page. Left, the queue of leads waiting for review; right, the post,
// what the AI made of it, and the reply. Reading params and the database is request-time work,
// so everything streams in behind <Suspense> (Cache Components).
export default function LeadPage({ params }: PageProps<"/leads/[id]">) {
  return (
    <Suspense fallback={<ReviewSkeleton />}>
      <LeadReview params={params} />
    </Suspense>
  );
}

async function LeadReview({ params }: Pick<PageProps<"/leads/[id]">, "params">) {
  // Check the session HERE, not only in the (app) layout: Next renders a layout and its page
  // in parallel, so the layout's check doesn't stop this component from reading the database.
  const user = await getCurrentUser();
  const { id } = await params;
  const [lead, queue] = await Promise.all([getLead(id), listReviewQueue()]);
  if (!lead) notFound();
  const priorContact = await getPriorContact(lead);

  const { prev, next, position } = neighbours(queue, id);
  const name = lead.authorName?.trim() || lead.authorHandle;
  const now = new Date();

  return (
    <div className="flex flex-1">
      <aside
        aria-label="Review queue"
        className="sticky top-0 hidden h-dvh w-[300px] shrink-0 flex-col border-r bg-card lg:flex"
      >
        <div className="flex h-12 shrink-0 items-center border-b px-3.5 text-[13px] font-semibold">
          New
          <span className="ml-1.5 font-normal text-muted-foreground tabular-nums">
            · {queue.length}
          </span>
        </div>
        <div className="flex-1 overflow-y-auto">
          <ReviewQueue items={queue} currentId={id} now={now} />
        </div>
      </aside>

      <main className="flex w-full max-w-[880px] min-w-0 flex-col gap-4 px-4 pt-5 pb-12 sm:px-8">
        <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
            <Link href="/leads" className="font-medium text-muted-foreground hover:text-foreground">
              Leads
            </Link>
            <span className="text-muted-foreground" aria-hidden="true">
              /
            </span>
            <span className="truncate font-semibold">{name}</span>
          </nav>
          {position && (
            <span className="text-xs text-muted-foreground tabular-nums">
              {position.index} of {position.total}
            </span>
          )}
          <span className="ml-auto flex items-center gap-1">
            <StepLink href={prev && `/leads/${prev.id}`} label="Previous lead">
              <ChevronLeftIcon />
            </StepLink>
            <StepLink href={next && `/leads/${next.id}`} label="Next lead">
              <ChevronRightIcon />
            </StepLink>
            <ReviewShortcuts
              prevHref={prev && `/leads/${prev.id}`}
              nextHref={next && `/leads/${next.id}`}
            />
          </span>
        </header>

        {priorContact && (lead.status === "NEW" || lead.status === "APPROVED") && (
          <PriorContactNotice prior={priorContact} handle={lead.authorHandle} />
        )}
        {/* One shared, optimistic status for the badge and the reply area (lead-status.tsx). */}
        <LeadStatusProvider status={lead.status} finalMessage={lead.finalMessage}>
          <PostPanel lead={lead} name={name} now={now} />
          <ReplyPanel
            lead={lead}
            now={now}
            nextHref={next ? `/leads/${next.id}` : "/leads"}
            reviewerName={user.name}
          />
        </LeadStatusProvider>
      </main>
    </div>
  );
}

// Previous / next lead in the queue, and "3 of 12". A lead that isn't in the queue any more
// (already reviewed) has no position; "next" is then the top of the queue.
function neighbours(queue: QueueItem[], id: string) {
  const index = queue.findIndex((item) => item.id === id);
  if (index === -1) {
    return { prev: null, next: queue[0] ?? null, position: null };
  }
  return {
    prev: queue[index - 1] ?? null,
    next: queue[index + 1] ?? null,
    position: { index: index + 1, total: queue.length },
  };
}

function StepLink({
  href,
  label,
  children,
}: {
  href: string | null;
  label: string;
  children: React.ReactNode;
}) {
  if (!href) {
    return (
      <Button variant="ghost" size="icon-sm" disabled aria-label={label} className="size-7">
        {children}
      </Button>
    );
  }
  return (
    <Button asChild variant="ghost" size="icon-sm" className="size-7">
      <Link href={href} aria-label={label} title={label}>
        {children}
      </Link>
    </Button>
  );
}

// Shown when someone on the team already wrote to this person about another post, so the
// reviewer can decide whether a second message is welcome (often it isn't).
function PriorContactNotice({ prior, handle }: { prior: PriorContact; handle: string }) {
  const who = prior.contactedBy?.name || prior.contactedBy?.email || "a former team member";
  return (
    <Notice tone="warning">
      <strong className="font-semibold">Already contacted.</strong> {who} wrote to @{handle} on{" "}
      {dateTime.format(prior.contactedAt!)} UTC about another post.{" "}
      <Link href={`/leads/${prior.id}`} className="font-medium underline underline-offset-2">
        See that lead
      </Link>
    </Notice>
  );
}

function PostPanel({ lead, name, now }: { lead: LeadDetail; name: string; now: Date }) {
  const { analysis } = lead;
  return (
    <Panel className="flex flex-col gap-4 p-4 sm:p-5">
      <div className="flex items-start gap-2.5">
        <Initials text={initialsOf(name)} className="size-9 text-xs" />
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold">{name}</span>
          <span className="truncate text-xs text-muted-foreground">
            @{lead.authorHandle} · {SOURCE_LABELS[lead.source] ?? lead.source} ·{" "}
            <time
              dateTime={lead.postedAt.toISOString()}
              title={`${dateTime.format(lead.postedAt)} UTC`}
            >
              {formatAgo(lead.postedAt, now)}
            </time>
          </span>
        </div>
        <Button asChild variant="outline" size="sm" className="ml-auto h-7 px-2 text-[13px]">
          <a href={lead.url} target="_blank" rel="noopener noreferrer">
            <ExternalLinkIcon aria-hidden="true" /> Open original
          </a>
        </Button>
      </div>

      <p className="text-[15px] leading-6 whitespace-pre-line">{lead.text}</p>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t pt-4 sm:grid-cols-3">
        <Fact label="Event">
          {analysis && !analysis.failed ? (
            <span className="flex flex-wrap gap-1.5">
              <EventBadge eventType={analysis.eventType} />
              {analysis.sensitive && <SensitiveBadge />}
            </span>
          ) : (
            <AnalysisBadges analysis={analysis} />
          )}
        </Fact>
        <Fact label="Confidence">
          {analysis && !analysis.failed ? <ConfidencePill confidence={analysis.confidence} /> : "–"}
        </Fact>
        <Fact label="Status">
          <LiveStatusBadge />
        </Fact>
      </dl>

      {analysis?.reasoning && (
        <div className="flex flex-col gap-1 rounded-md bg-subtle px-3.5 py-3">
          <span className="text-xs font-medium text-muted-foreground">Classification notes</span>
          <p className="text-[13px] leading-5 text-foreground-soft">{analysis.reasoning}</p>
          {!analysis.failed && (
            <span className="font-mono text-[11px] text-muted-foreground">{analysis.model}</span>
          )}
        </div>
      )}
    </Panel>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="text-[13px]">{children}</dd>
    </div>
  );
}

function ReplyPanel({
  lead,
  now,
  nextHref,
  reviewerName,
}: {
  lead: LeadDetail;
  now: Date;
  nextHref: string;
  reviewerName: string;
}) {
  const draft = lead.drafts[0];
  const sensitive = lead.analysis?.sensitive ?? false;
  // Only posts that passed classification get AI drafts (same rule as relevantWhere).
  const canDraft =
    !!lead.analysis &&
    !lead.analysis.failed &&
    lead.analysis.isLifeEvent &&
    lead.analysis.confidence >= MIN_CONFIDENCE;

  return (
    <Panel className="flex flex-col gap-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[15px] font-semibold">Reply</h2>
        {lead.status === "NEW" && (
          <span className="text-xs text-muted-foreground">
            {draft
              ? `AI draft v${lead.drafts.length} · ${formatAgo(draft.createdAt, now)}`
              : canDraft
                ? "No AI draft yet"
                : "Not a life event, so no AI draft. You can still write one."}
          </span>
        )}
      </div>

      <ReplyActions
        postId={lead.id}
        url={lead.url}
        serverStatus={lead.status}
        draft={draft ? { id: draft.id, content: draft.content } : null}
        sensitive={sensitive}
        canDraft={canDraft}
        nextHref={nextHref}
        reviewerName={reviewerName}
      />

      <AuditTrail lead={lead} />

      <p className="flex items-center gap-2 border-t pt-3 text-xs text-muted-foreground">
        <InfoIcon className="size-3.5 shrink-0" aria-hidden="true" />
        Messages are never sent automatically. Copy it and reply yourself.
      </p>

      {lead.drafts.length > 1 && <DraftHistory lead={lead} />}
    </Panel>
  );
}

// Who did what, and when (the who/when pairs on the Post). Times in UTC.
function AuditTrail({ lead }: { lead: LeadDetail }) {
  const reviewer = lead.reviewedBy?.email ?? "a deleted user";
  const lines: string[] = [];
  if (lead.reviewedAt && lead.status !== "NEW" && lead.status !== "REJECTED") {
    lines.push(`Approved by ${reviewer} · ${dateTime.format(lead.reviewedAt)} UTC`);
  }
  if (lead.reviewedAt && lead.status === "REJECTED") {
    lines.push(`Rejected by ${reviewer} · ${dateTime.format(lead.reviewedAt)} UTC`);
  }
  if (lead.contactedAt) {
    const who = lead.contactedBy?.email ?? "a deleted user";
    lines.push(`Marked as contacted by ${who} · ${dateTime.format(lead.contactedAt)} UTC`);
  }
  if (lead.repliedAt) {
    const who = lead.repliedBy?.email ?? "a deleted user";
    lines.push(`Marked as replied by ${who} · ${dateTime.format(lead.repliedAt)} UTC`);
  }
  if (lead.closedAt && (lead.status === "WON" || lead.status === "LOST")) {
    const who = lead.closedBy?.email ?? "a deleted user";
    const outcome = lead.status === "WON" ? "won" : "not interested";
    lines.push(`Marked as ${outcome} by ${who} · ${dateTime.format(lead.closedAt)} UTC`);
  }
  if (lines.length === 0) return null;

  return (
    <ul className="flex flex-col gap-1 text-xs text-muted-foreground">
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}

function DraftHistory({ lead }: { lead: LeadDetail }) {
  return (
    <details className="text-[13px]">
      <summary className="cursor-pointer font-medium text-muted-foreground hover:text-foreground">
        Earlier AI drafts ({lead.drafts.length - 1})
      </summary>
      <ol className="mt-3 flex flex-col gap-2">
        {lead.drafts.slice(1).map((draft, i) => (
          <li key={draft.id} className="flex flex-col gap-1 rounded-md border px-3.5 py-2.5">
            <span className="font-mono text-[11px] text-muted-foreground">
              v{lead.drafts.length - 1 - i} · {dateTime.format(draft.createdAt)} UTC
            </span>
            <p className="leading-relaxed text-foreground-soft">{draft.content}</p>
          </li>
        ))}
      </ol>
    </details>
  );
}

function ReviewSkeleton() {
  return (
    <div className="flex flex-1" aria-busy="true">
      <div className="hidden h-dvh w-[300px] shrink-0 border-r bg-card lg:block" />
      <div className="flex w-full max-w-[880px] flex-col gap-4 px-4 pt-5 sm:px-8">
        <div className="h-6 w-56 animate-pulse rounded-md bg-muted" />
        <div className="h-64 animate-pulse rounded-lg bg-muted" />
        <div className="h-72 animate-pulse rounded-lg bg-muted" />
      </div>
    </div>
  );
}
