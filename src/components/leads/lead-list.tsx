import Link from "next/link";

import { Initials } from "@/components/layout/brand";
import {
  AnalysisBadges,
  badgeBase,
  ConfidencePill,
  EventBadge,
  SensitiveBadge,
} from "@/components/leads/analysis-badges";
import { StatusBadge } from "@/components/leads/status-badge";
import { formatAge, formatAgo, initialsOf } from "@/lib/format";
import { authorKey, type LeadListItem } from "@/lib/leads/queries";
import { cn } from "@/lib/utils";

const COLUMNS =
  "grid grid-cols-[minmax(170px,1.1fr)_minmax(220px,2.4fr)_140px_84px_76px_64px_96px] gap-4 px-3.5";

const SOURCE_LABELS: Record<string, string> = {
  bluesky: "Bluesky",
  mastodon: "Mastodon",
  sample: "Sample",
};

function displayName(lead: LeadListItem) {
  return lead.authorName?.trim() || lead.authorHandle;
}

// The review queue. A table on wide screens, cards on phones. Every row opens the review page.
// `now` is passed in so every "12m ago" on the page uses the same clock.
// `contactedAuthors`: people already contacted through some lead (see contactedAuthorKeys).
export function LeadList({
  leads,
  now,
  empty,
  contactedAuthors,
}: {
  leads: LeadListItem[];
  now: Date;
  empty: React.ReactNode;
  contactedAuthors: Set<string>;
}) {
  if (leads.length === 0) return <>{empty}</>;

  return (
    <>
      <div className="hidden overflow-x-auto rounded-lg border bg-card md:block">
        <div role="table" aria-label="Leads" className="min-w-[960px]">
          <div role="rowgroup">
            <div
              role="row"
              className={`${COLUMNS} h-[34px] items-center border-b bg-subtle text-xs font-medium text-muted-foreground`}
            >
              {["Author", "Post", "Event", "Confidence", "Source", "Age", "Status"].map((name) => (
                <div key={name} role="columnheader">
                  {name}
                </div>
              ))}
            </div>
          </div>
          <div role="rowgroup">
            {leads.map((lead) => (
              <LeadRow
                key={lead.id}
                lead={lead}
                now={now}
                contactedBefore={isRepeat(lead, contactedAuthors)}
              />
            ))}
          </div>
        </div>
      </div>

      <ul className="flex flex-col overflow-hidden rounded-lg border bg-card md:hidden">
        {leads.map((lead) => (
          <LeadCard
            key={lead.id}
            lead={lead}
            now={now}
            contactedBefore={isRepeat(lead, contactedAuthors)}
          />
        ))}
      </ul>
    </>
  );
}

// Only worth flagging while a lead could still lead to a message (New or Approved).
function isRepeat(lead: LeadListItem, contactedAuthors: Set<string>) {
  return (
    (lead.status === "NEW" || lead.status === "APPROVED") && contactedAuthors.has(authorKey(lead))
  );
}

// Amber like Sensitive: a reason to slow down before writing to this person again.
function ContactedBeforeBadge() {
  return (
    <span
      title="Someone on the team already contacted this person about another post."
      className={cn(badgeBase, "border-warning-border bg-warning-soft text-warning-foreground")}
    >
      Contacted before
    </span>
  );
}

type RowProps = { lead: LeadListItem; now: Date; contactedBefore: boolean };

function LeadRow({ lead, now, contactedBefore }: RowProps) {
  const name = displayName(lead);
  return (
    <Link
      href={`/leads/${lead.id}`}
      role="row"
      className={`${COLUMNS} min-h-[52px] items-center border-b py-2 transition-colors duration-100 last:border-b-0 hover:bg-subtle`}
    >
      <div role="cell" className="flex min-w-0 items-center gap-2">
        <Initials text={initialsOf(name)} />
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-[13px] font-semibold">{name}</span>
          <span className="truncate text-xs text-muted-foreground">@{lead.authorHandle}</span>
        </div>
      </div>
      <div role="cell" className="min-w-0">
        <p className="line-clamp-2 text-[13px] leading-[19px] text-foreground-soft">{lead.text}</p>
      </div>
      <div role="cell" className="flex flex-col items-start gap-1">
        <AnalysisSummary lead={lead} />
        {contactedBefore && <ContactedBeforeBadge />}
      </div>
      <div role="cell">
        {lead.analysis && !lead.analysis.failed && (
          <ConfidencePill confidence={lead.analysis.confidence} />
        )}
      </div>
      <div role="cell" className="text-xs whitespace-nowrap text-muted-foreground">
        {SOURCE_LABELS[lead.source] ?? lead.source}
      </div>
      <div role="cell" className="text-xs text-muted-foreground tabular-nums">
        <time dateTime={lead.postedAt.toISOString()} title={lead.postedAt.toUTCString()}>
          {formatAgo(lead.postedAt, now)}
        </time>
      </div>
      <div role="cell">
        <StatusBadge status={lead.status} />
      </div>
    </Link>
  );
}

// Event + sensitive, or the "not analyzed / failed" badge.
function AnalysisSummary({ lead }: { lead: LeadListItem }) {
  const { analysis } = lead;
  if (!analysis || analysis.failed) return <AnalysisBadges analysis={analysis} />;
  return (
    <>
      <EventBadge eventType={analysis.eventType} />
      {analysis.sensitive && <SensitiveBadge />}
    </>
  );
}

function LeadCard({ lead, now, contactedBefore }: RowProps) {
  const name = displayName(lead);
  return (
    <li className="border-b last:border-b-0">
      <Link href={`/leads/${lead.id}`} className="flex gap-2.5 px-3.5 py-3 hover:bg-subtle">
        <Initials text={initialsOf(name)} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-baseline gap-2">
            <span className="truncate text-[13px] font-semibold">{name}</span>
            <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">
              {formatAge(lead.postedAt, now)}
            </span>
          </div>
          <p className="line-clamp-2 text-[13px] leading-[19px] text-foreground-soft">
            {lead.text}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <AnalysisSummary lead={lead} />
            {contactedBefore && <ContactedBeforeBadge />}
            {lead.analysis && !lead.analysis.failed && (
              <ConfidencePill confidence={lead.analysis.confidence} />
            )}
            {lead.status !== "NEW" && <StatusBadge status={lead.status} />}
          </div>
        </div>
      </Link>
    </li>
  );
}

// Left-aligned empty state: what's missing and the next step.
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-1 rounded-lg border bg-card px-5 py-6">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      <p className="text-[13px] text-muted-foreground">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
