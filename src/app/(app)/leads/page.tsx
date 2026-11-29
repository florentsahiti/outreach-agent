import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LeadList } from "@/components/leads/lead-list";
import { SearchSummaryBanner } from "@/components/leads/search-summary-banner";
import { Button } from "@/components/ui/button";
import { getSearchSummary, listLeads } from "@/lib/leads/queries";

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
            Every post found by the team, newest first.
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

      <Suspense fallback={<ResultsSkeleton />}>
        <LeadsResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LeadsResults({ searchParams }: Pick<PageProps<"/leads">, "searchParams">) {
  const { search } = await searchParams;
  const searchId = typeof search === "string" ? search : undefined;

  const [summary, leads] = await Promise.all([
    searchId ? getSearchSummary(searchId) : null,
    listLeads({ searchId }),
  ]);

  return (
    <>
      {searchId && !summary && (
        <p className="rounded-md bg-[#fdebec] px-4 py-3 text-sm text-destructive">
          That search doesn&apos;t exist.
        </p>
      )}
      {summary && <SearchSummaryBanner summary={summary} />}

      <LeadList
        leads={leads}
        emptyMessage={
          summary && summary.found > 0
            ? "Nothing new in this search: every post was already in your leads."
            : undefined
        }
      />
    </>
  );
}

function ResultsSkeleton() {
  return (
    <div className="grid gap-3" aria-busy="true">
      <div className="h-24 animate-pulse rounded-lg bg-muted" />
      <div className="h-64 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}
