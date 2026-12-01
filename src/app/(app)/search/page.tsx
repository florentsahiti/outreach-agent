import type { Metadata } from "next";
import { Suspense } from "react";

import { Notice, Page, PageHeader, Panel } from "@/components/layout/page";
import { RecentSearches, RecentSearchesSkeleton } from "@/components/search/recent-searches";
import { SearchForm } from "@/components/search/search-form";
import { isDemoMode, SELECTABLE_SOURCES } from "@/lib/sources";

export const metadata: Metadata = { title: "Search · Warmline" };

// The form renders instantly; "Recent searches" reads the session and the database, so it
// streams in behind its own <Suspense>.
export default function SearchPage() {
  return (
    <Page>
      <PageHeader
        title="Find conversations"
        description="Search public posts for life events. Results land in Leads for review."
      />

      {isDemoMode() && (
        <Notice tone="warning">
          Demo mode is on: searches use built-in sample posts, not live data.
        </Notice>
      )}

      <Panel className="p-4">
        <SearchForm sources={SELECTABLE_SOURCES} />
      </Panel>

      <Suspense fallback={<RecentSearchesSkeleton />}>
        <RecentSearches />
      </Suspense>
    </Page>
  );
}
