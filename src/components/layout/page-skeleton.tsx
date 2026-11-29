// Grey placeholder blocks shown while a page's data loads.
export function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-3 px-6 py-16" aria-busy="true">
      <div className="h-9 w-48 animate-pulse rounded-md bg-muted" />
      <div className="h-4 w-72 animate-pulse rounded-md bg-muted" />
      <div className="mt-8 h-40 w-full animate-pulse rounded-lg bg-muted" />
    </div>
  );
}
