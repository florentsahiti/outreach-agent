import type { Metadata } from "next";

import { SearchForm } from "@/components/search/search-form";
import { isDemoMode, SELECTABLE_SOURCES } from "@/lib/sources";

export const metadata: Metadata = { title: "Search · Outreach Agent" };

export default function SearchPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16">
      <h1 className="font-serif text-4xl tracking-tight">Find life events</h1>
      <p className="mt-3 max-w-xl leading-relaxed text-muted-foreground">
        Search public posts for people sharing a new baby, a new home, a loss in the family or a new
        business. Every result is reviewed by a person before anyone replies.
      </p>

      {isDemoMode() && (
        <p className="mt-6 rounded-md bg-[#fbf3db] px-3 py-2 text-sm text-[#956400]">
          Demo mode is on: searches use built-in sample posts, not live data.
        </p>
      )}

      <div className="mt-10 rounded-lg border bg-card p-6 sm:p-8">
        <SearchForm sources={SELECTABLE_SOURCES} />
      </div>
    </main>
  );
}
