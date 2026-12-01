// Gray placeholder blocks shown while a page's data loads, shaped like a page header + panel.
export function PageSkeleton() {
  return (
    <div
      className="flex w-full max-w-[1160px] flex-col gap-4 px-4 pt-6 pb-12 sm:px-8"
      aria-busy="true"
    >
      <div className="h-7 w-48 animate-pulse rounded-md bg-muted" />
      <div className="h-4 w-80 max-w-full animate-pulse rounded-md bg-muted" />
      <div className="mt-2 h-40 w-full animate-pulse rounded-lg bg-muted" />
    </div>
  );
}
