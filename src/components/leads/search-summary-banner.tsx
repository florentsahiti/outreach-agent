import Link from "next/link";

import type { SearchSummary } from "@/lib/leads/queries";

// Shown at the top of /leads?search=<id> right after a search.
export function SearchSummaryBanner({ summary }: { summary: SearchSummary }) {
  return (
    <div className="grid gap-3">
      {summary.usedSample && (
        <p role="status" className="rounded-md bg-[#fbf3db] px-4 py-3 text-sm text-[#956400]">
          <strong className="font-medium">Sample data.</strong>{" "}
          {summary.failedSources.length > 0
            ? `Couldn't reach ${summary.failedSources.join(", ")}, so these are fictional demo posts.`
            : "Demo mode is on, so these are fictional demo posts, not live results."}
        </p>
      )}
      {!summary.usedSample && summary.failedSources.length > 0 && (
        <p role="status" className="rounded-md bg-[#fdebec] px-4 py-3 text-sm text-destructive">
          Some sources failed: {summary.failedSources.join(", ")}. Showing results from the rest.
        </p>
      )}

      <div className="rounded-lg border bg-card px-5 py-4">
        <p className="text-sm text-muted-foreground">
          Search for{" "}
          {summary.keywords.map((keyword, i) => (
            <span key={keyword}>
              {i > 0 && ", "}
              <span className="text-foreground">&ldquo;{keyword}&rdquo;</span>
            </span>
          ))}
        </p>
        <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <Stat label="Found" value={summary.found} />
          <Stat label="New" value={summary.new} />
          <Stat label="Already stored" value={summary.duplicates} />
        </dl>
        {summary.new > 0 && (
          <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-2 border-t pt-3 text-sm">
            <Stat label="AI: life events" value={summary.relevant} />
            <Stat label="Drafts written" value={summary.drafted} />
            <Stat label="Hidden as not relevant" value={summary.hidden} />
            {summary.analysisFailed > 0 && (
              <Stat label="Analysis failed" value={summary.analysisFailed} />
            )}
          </dl>
        )}
        {summary.duplicates > 0 && (
          <p className="mt-3 text-xs text-muted-foreground">
            Posts that were already stored are not listed again here.{" "}
            <Link href="/leads" className="underline underline-offset-4">
              View all leads
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-mono text-base text-foreground">{value}</dd>
    </div>
  );
}
