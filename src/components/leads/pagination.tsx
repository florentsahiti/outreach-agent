import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

// Previous / Next links under the table. They keep every other URL param (filters) and only
// change ?page=. A disabled button is shown at either end so the layout doesn't jump.
export function Pagination({
  page,
  pageCount,
  params,
}: {
  page: number;
  pageCount: number;
  params: Record<string, string | string[] | undefined>;
}) {
  if (pageCount <= 1) return null;

  function hrefFor(target: number) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (key !== "page" && typeof value === "string") query.set(key, value);
    }
    if (target > 1) query.set("page", String(target));
    const qs = query.toString();
    return qs ? `/leads?${qs}` : "/leads";
  }

  return (
    <nav
      aria-label="Pages"
      className="flex items-center justify-between gap-2 text-xs text-muted-foreground"
    >
      <span className="tabular-nums">
        Page {page} of {pageCount}
      </span>
      <span className="flex gap-1.5">
        <PageLink href={page > 1 ? hrefFor(page - 1) : null} label="Previous">
          <ChevronLeftIcon aria-hidden="true" /> Previous
        </PageLink>
        <PageLink href={page < pageCount ? hrefFor(page + 1) : null} label="Next">
          Next <ChevronRightIcon aria-hidden="true" />
        </PageLink>
      </span>
    </nav>
  );
}

function PageLink({
  href,
  label,
  children,
}: {
  href: string | null;
  label: string;
  children: React.ReactNode;
}) {
  const className = "h-7 px-2 text-[13px]";
  if (!href) {
    return (
      <Button variant="outline" size="sm" disabled className={className} aria-label={label}>
        {children}
      </Button>
    );
  }
  return (
    <Button asChild variant="outline" size="sm" className={className}>
      <Link href={href} rel={label === "Next" ? "next" : "prev"}>
        {children}
      </Link>
    </Button>
  );
}
