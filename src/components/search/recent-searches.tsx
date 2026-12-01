import Link from "next/link";

import { RunAgainButton } from "@/components/search/run-again-button";
import { formatAgo } from "@/lib/format";
import { listRecentSearches } from "@/lib/leads/queries";
import { getCurrentUser } from "@/lib/session";
import { isSelectableSource, SELECTABLE_SOURCES } from "@/lib/sources";

const COLUMNS = "grid grid-cols-[minmax(0,2fr)_150px_70px_80px_120px] items-center gap-4 px-3.5";

function sourceLabel(name: string) {
  return SELECTABLE_SOURCES.find((s) => s.name === name)?.label ?? name;
}

// The logged-in user's last 5 searches. Keywords open that search's results; "Run again"
// repeats it. Reads the session and the database, so the page wraps it in <Suspense>.
export async function RecentSearches() {
  const user = await getCurrentUser();
  const searches = await listRecentSearches(user.id);
  if (searches.length === 0) return null;

  const now = new Date();
  return (
    <section aria-labelledby="recent-searches" className="mt-2 flex flex-col gap-2">
      <h2 id="recent-searches" className="text-[15px] font-semibold">
        Recent searches
      </h2>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full min-w-[620px] text-left">
          <thead>
            <tr
              className={`${COLUMNS} h-[34px] bg-subtle text-xs font-medium text-muted-foreground`}
            >
              <th className="font-medium">Keywords</th>
              <th className="font-medium">Sources</th>
              <th className="font-medium">New leads</th>
              <th className="font-medium">Ran</th>
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {searches.map((search) => (
              <tr
                key={search.id}
                className={`${COLUMNS} h-11 border-t transition-colors duration-100 hover:bg-subtle`}
              >
                <td className="truncate text-[13px]">
                  <Link
                    href={`/leads?search=${search.id}`}
                    className="hover:text-primary hover:underline"
                    title="Open the results of this search"
                  >
                    {search.keywords.join(", ")}
                  </Link>
                </td>
                <td className="truncate text-xs text-muted-foreground">
                  {search.sources.map(sourceLabel).join(", ")}
                  {search.usedSample && " (sample)"}
                </td>
                <td className="text-[13px] tabular-nums">{search._count.posts}</td>
                <td className="text-xs text-muted-foreground tabular-nums">
                  {formatAgo(search.createdAt, now)}
                </td>
                <td className="flex justify-end">
                  <RunAgain keywords={search.keywords} sources={search.sources} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// Only sources a user can still pick count (never the "sample" fallback). A search that used
// none of them can't be repeated as-is, so it gets no button.
function RunAgain({ keywords, sources }: { keywords: string[]; sources: string[] }) {
  const selectable = sources.filter(isSelectableSource);
  if (selectable.length === 0) return null;
  return <RunAgainButton keywords={keywords} sources={selectable} />;
}

export function RecentSearchesSkeleton() {
  return <div className="mt-2 h-40 animate-pulse rounded-lg bg-muted" aria-busy="true" />;
}
