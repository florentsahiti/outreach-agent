"use client";

import { InboxIcon, SearchIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { href: "/search", label: "Search", icon: SearchIcon },
  { href: "/leads", label: "Leads", icon: InboxIcon },
];

type Counts = Partial<Record<string, number>>;

// Sidebar links. Highlights the current page and shows a count next to a link (new leads).
// usePathname() counts as request data on dynamic routes like /leads/[id], so the layout
// renders this inside <Suspense> with MainNavFallback.
export function MainNav({ counts = {} }: { counts?: Counts }) {
  const pathname = usePathname();
  return (
    <NavLinks
      isActive={(href) => pathname === href || pathname.startsWith(`${href}/`)}
      counts={counts}
    />
  );
}

// Same links without the highlight or counts, shown for a moment while they load.
export function MainNavFallback() {
  return <NavLinks isActive={() => false} counts={{}} />;
}

function NavLinks({ isActive, counts }: { isActive: (href: string) => boolean; counts: Counts }) {
  return (
    <nav aria-label="Main" className="flex gap-px md:flex-col">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(href);
        const count = counts[href];
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-8 items-center gap-2.5 rounded-md px-2 text-sm transition-colors duration-100",
              active
                ? "bg-tint font-semibold text-primary"
                : "font-medium text-foreground-soft hover:bg-subtle",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
            {count ? (
              <span className="ml-auto pl-2 text-xs font-medium text-muted-foreground tabular-nums">
                <span className="sr-only">(</span>
                {count}
                <span className="sr-only"> new)</span>
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
