import Link from "next/link";

import { Notice } from "@/components/layout/page";
import { AnalysisProgress } from "@/components/leads/analysis-progress";
import { STALLED_AFTER_MS } from "@/lib/leads/constants";
import type { SearchSummary } from "@/lib/leads/queries";

// Shown at the top of /leads?search=<id> right after a search: what was searched, what came
// back, and what the AI did with it. Warnings first (sample data, sources that failed).
// `now` comes from the page, so one render uses one clock.
export function SearchSummaryBanner({ summary, now }: { summary: SearchSummary; now: Date }) {
  const analyzing = !summary.analyzedAt && summary.new > 0;
  const stalled = analyzing && now.getTime() - summary.createdAt.getTime() > STALLED_AFTER_MS;

  return (
    <div className="flex flex-col gap-2">
      {summary.usedSample && (
        <Notice tone="warning">
          <strong className="font-medium">Sample data.</strong>{" "}
          {summary.failedSources.length > 0
            ? `Couldn't reach ${summary.failedSources.join(", ")}, so these are fictional demo posts.`
            : "Demo mode is on, so these are fictional demo posts, not live results."}
        </Notice>
      )}
      {!summary.usedSample && summary.failedSources.length > 0 && (
        <Notice tone="warning">
          {summary.failedSources.join(", ")} did not respond. Showing results from the other
          sources.
        </Notice>
      )}

      <div className="flex flex-col gap-2 rounded-lg border bg-card px-4 py-3">
        <p className="text-[13px] text-muted-foreground">
          Results for{" "}
          {summary.keywords.map((keyword, i) => (
            <span key={keyword}>
              {i > 0 && ", "}
              <span className="font-medium text-foreground">&ldquo;{keyword}&rdquo;</span>
            </span>
          ))}
        </p>
        <dl className="flex flex-wrap gap-x-6 gap-y-1">
          <Stat label="Found" value={summary.found} />
          <Stat label="New" value={summary.new} />
          <Stat label="Already stored" value={summary.duplicates} />
          {summary.new > 0 && !analyzing && (
            <>
              <Stat label="Life events" value={summary.relevant} />
              <Stat label="Drafts written" value={summary.drafted} />
              <Stat label="Hidden" value={summary.hidden} />
              {summary.analysisFailed > 0 && (
                <Stat label="Analysis failed" value={summary.analysisFailed} />
              )}
            </>
          )}
        </dl>
        {analyzing && (
          <AnalysisProgress
            searchId={summary.id}
            total={summary.new}
            analyzed={summary.analyzed}
            drafted={summary.drafted}
            stalled={stalled}
          />
        )}
        {summary.duplicates > 0 && (
          <p className="text-xs text-muted-foreground">
            Posts that were already stored are not listed again here.{" "}
            <Link href="/leads" className="font-medium text-primary hover:text-primary-hover">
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
    <div className="flex items-baseline gap-1.5 text-[13px]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
