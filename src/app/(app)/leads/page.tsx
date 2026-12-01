import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LeadFilters } from "@/components/leads/lead-filters";
import { LeadList } from "@/components/leads/lead-list";
import { LeadsDashboard, LeadsDashboardSkeleton } from "@/components/leads/leads-dashboard";
import { SearchSummaryBanner } from "@/components/leads/search-summary-banner";
import { Button } from "@/components/ui/button";
import { MIN_CONFIDENCE } from "@/lib/leads/constants";
import {
  countHiddenLeads,
  getSearchSummary,
  listLeads,
  listSources,
  type SearchSummary,
} from "@/lib/leads/queries";
import { type LeadFilters as Filters, parseLeadFilters } from "@/lib/validation/leads";

export const metadata: Metadata = { title: "Leads · Outreach Agent" };

// /leads shows every lead. /leads?search=<id> shows the posts a search found for the first time,
// with a summary banner. The heading renders instantly; the part that reads the URL and the
// database streams in behind <Suspense> (Next 16 Cache Components).
export default function LeadsPage({ searchParams }: PageProps<"/leads">) {
  return (
    <main className="mx-auto grid w-full max-w-5xl gap-8 px-6 py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl tracking-tight">Leads</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Every post found by the team, newest first. Open one to review its reply.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/leads">All leads</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/search">New search</Link>
          </Button>
        </div>
      </div>

      {/* Its own Suspense: the numbers and the list load in parallel, neither waits for the other. */}
      <Suspense fallback={<LeadsDashboardSkeleton />}>
        <LeadsDashboard />
      </Suspense>

      <Suspense fallback={<ResultsSkeleton />}>
        <LeadsResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LeadsResults({ searchParams }: Pick<PageProps<"/leads">, "searchParams">) {
  const filters = parseLeadFilters(await searchParams);
  const { searchId, showHidden } = filters;

  const [summary, leads, hiddenCount, sources] = await Promise.all([
    searchId ? getSearchSummary(searchId) : null,
    listLeads(filters),
    countHiddenLeads(filters),
    listSources(),
  ]);

  return (
    <>
      {searchId && !summary && (
        <p className="rounded-md bg-[#fdebec] px-4 py-3 text-sm text-destructive">
          That search doesn&apos;t exist.
        </p>
      )}
      {summary && <SearchSummaryBanner summary={summary} />}

      {/* key: remount the form when the URL changes, so the inputs show the current filters. */}
      <LeadFilters key={JSON.stringify(filters)} filters={filters} sources={sources} />

      {hiddenCount > 0 && (
        <p className="text-sm text-muted-foreground">
          {showHidden
            ? `Including ${hiddenCount} post${hiddenCount > 1 ? "s" : ""} the AI marked as not relevant or low confidence.`
            : `${hiddenCount} post${hiddenCount > 1 ? "s" : ""} hidden: not a life event, or confidence below ${MIN_CONFIDENCE * 100}%. Tick "Show hidden" to see them.`}
        </p>
      )}

      <LeadList leads={leads} emptyMessage={emptyMessage(summary, hiddenCount, filters)} />
    </>
  );
}

function emptyMessage(summary: SearchSummary | null, hiddenCount: number, filters: Filters) {
  if (summary && summary.new === 0 && summary.found > 0) {
    return "Nothing new in this search: every post was already in your leads.";
  }
  if (filters.status || filters.eventType || filters.source || filters.q) {
    return "No leads match these filters.";
  }
  if (hiddenCount > 0) {
    return 'The AI didn\'t find any life events here. Use "Show hidden" to see every post.';
  }
  return undefined;
}

function ResultsSkeleton() {
  return (
    <div className="grid gap-3" aria-busy="true">
      <div className="h-24 animate-pulse rounded-lg bg-muted" />
      <div className="h-64 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}
