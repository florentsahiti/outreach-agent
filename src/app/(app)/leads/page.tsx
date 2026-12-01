import { SearchIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Notice, Page, PageHeader } from "@/components/layout/page";
import { LeadFilters } from "@/components/leads/lead-filters";
import { EmptyState, LeadList } from "@/components/leads/lead-list";
import { LeadsDashboard, LeadsDashboardSkeleton } from "@/components/leads/leads-dashboard";
import { Pagination } from "@/components/leads/pagination";
import { SearchSummaryBanner } from "@/components/leads/search-summary-banner";
import { Button } from "@/components/ui/button";
import { pluralize } from "@/lib/format";
import {
  contactedAuthorKeys,
  countHiddenLeads,
  getSearchSummary,
  listLeads,
  listSources,
  type SearchSummary,
} from "@/lib/leads/queries";
import { getCurrentUser } from "@/lib/session";
import { type LeadFilters as Filters, parseLeadFilters } from "@/lib/validation/leads";

export const metadata: Metadata = { title: "Leads · Warmline" };

type SearchParams = PageProps<"/leads">["searchParams"];

// /leads shows every lead. /leads?search=<id> shows the posts a search found for the first
// time, with a summary banner. The header renders instantly; the stat strip and the table read
// the URL and the database, so each streams in behind its own <Suspense> (Next 16 Cache
// Components). They load in parallel, neither waits for the other.
export default function LeadsPage({ searchParams }: PageProps<"/leads">) {
  return (
    <Page>
      <PageHeader
        title="Leads"
        description="Review drafted replies. Approve, then copy and reply yourself."
        actions={
          <Button asChild size="sm">
            <Link href="/search">
              <SearchIcon aria-hidden="true" />
              Find conversations
            </Link>
          </Button>
        }
      />

      <Suspense fallback={<LeadsDashboardSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>

      <Suspense fallback={<ResultsSkeleton />}>
        <LeadsResults searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function Dashboard({ searchParams }: { searchParams: SearchParams }) {
  const { status } = parseLeadFilters(await searchParams);
  return <LeadsDashboard active={status} />;
}

async function LeadsResults({ searchParams }: { searchParams: SearchParams }) {
  // Check the session HERE, not only in the (app) layout: Next renders a layout and its page
  // in parallel, so the layout's check doesn't stop this component from reading the database.
  await getCurrentUser();
  const params = await searchParams;
  const filters = parseLeadFilters(params);
  const { searchId, showHidden, page } = filters;

  const [summary, { leads, total, pageSize }, hiddenCount, sources] = await Promise.all([
    searchId ? getSearchSummary(searchId) : null,
    listLeads(filters),
    countHiddenLeads(filters),
    listSources(),
  ]);
  // Needs this page's leads, so it runs after the list query.
  const contactedAuthors = await contactedAuthorKeys(leads);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  return (
    <>
      {searchId && !summary && <Notice tone="error">That search doesn&apos;t exist.</Notice>}
      {summary && <SearchSummaryBanner summary={summary} now={new Date()} />}

      {/* key: remount the form when the URL changes, so the inputs show the current filters. */}
      <LeadFilters
        key={JSON.stringify(filters)}
        filters={filters}
        sources={sources}
        summary={total > 0 ? `Showing ${first}–${last} of ${total}` : null}
      />

      {hiddenCount > 0 && !showHidden && (
        <p className="text-xs text-muted-foreground">
          {pluralize(hiddenCount, "post")} hidden: not a life event, or the AI wasn&apos;t sure
          enough. Tick &ldquo;Show hidden&rdquo; to see them.
        </p>
      )}

      <LeadList
        leads={leads}
        contactedAuthors={contactedAuthors}
        now={new Date()}
        empty={<Empty summary={summary} hiddenCount={hiddenCount} filters={filters} />}
      />

      <Pagination page={page} pageCount={pageCount} params={params} />
    </>
  );
}

// Says what's missing and what to do next, depending on why the list is empty.
function Empty({
  summary,
  hiddenCount,
  filters,
}: {
  summary: SearchSummary | null;
  hiddenCount: number;
  filters: Filters;
}) {
  if (filters.page > 1) {
    return (
      <EmptyState
        title="No more leads"
        description="This page is past the end of the list."
        action={<ClearLink href="/leads" label="Back to the first page" />}
      />
    );
  }
  if (summary && summary.new === 0 && summary.found > 0) {
    return (
      <EmptyState
        title="Nothing new in this search"
        description="Every post it found was already in your leads."
        action={<ClearLink href="/leads" label="View all leads" />}
      />
    );
  }
  if (filters.status === "NEW" && !filters.eventType && !filters.source && !filters.q) {
    return (
      <EmptyState
        title="Queue is clear"
        description="All new leads are reviewed. Approved replies are waiting in Approved."
        action={<ClearLink href="/leads?status=APPROVED" label="View approved" />}
      />
    );
  }
  if (filters.status || filters.eventType || filters.source || filters.q) {
    return (
      <EmptyState
        title="No leads match these filters"
        description="Change the event or source, or tick “Show hidden”."
        action={
          <ClearLink
            href={filters.searchId ? `/leads?search=${filters.searchId}` : "/leads"}
            label="Clear filters"
          />
        }
      />
    );
  }
  if (hiddenCount > 0) {
    return (
      <EmptyState
        title="No life events here"
        description="The AI didn't find any life events. Tick “Show hidden” to see every post."
      />
    );
  }
  return (
    <EmptyState
      title="No leads yet"
      description="Run a search to pull in public posts about life events."
      action={
        <Button asChild size="sm">
          <Link href="/search">
            <SearchIcon aria-hidden="true" />
            Find conversations
          </Link>
        </Button>
      }
    />
  );
}

function ClearLink({ href, label }: { href: string; label: string }) {
  return (
    <Button asChild variant="outline" size="sm">
      <Link href={href}>{label}</Link>
    </Button>
  );
}

// Skeleton rows shaped like the table, so nothing jumps when the data arrives.
function ResultsSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true">
      <div className="h-[30px] w-full max-w-xl animate-pulse rounded-md bg-muted" />
      <div className="overflow-hidden rounded-lg border bg-card">
        <div className="h-[34px] border-b bg-subtle" />
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex h-[52px] items-center gap-4 border-b px-3.5 last:border-b-0">
            <div className="size-7 animate-pulse rounded-full bg-muted" />
            <div className="h-3 w-32 animate-pulse rounded bg-muted" />
            <div className="h-3 flex-1 animate-pulse rounded bg-muted" />
            <div className="h-5 w-20 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
