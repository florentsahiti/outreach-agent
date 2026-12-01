"use client";

import { InboxIcon, SearchIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { href: "/search", label: "Search", icon: SearchIcon },
  { href: "/leads", label: "Leads", icon: InboxIcon },
];

// Only shown to admins (the server decides, see SidebarNav; the page itself checks too).
const ADMIN_ITEMS = [{ href: "/admin/team", label: "Team", icon: UsersIcon }];

type Counts = Partial<Record<string, number>>;

// Sidebar links. Highlights the current page and shows a count next to a link (new leads).
// usePathname() counts as request data on dynamic routes like /leads/[id], so the layout
// renders this inside <Suspense> with MainNavFallback.
export function MainNav({ counts = {}, isAdmin = false }: { counts?: Counts; isAdmin?: boolean }) {
  const pathname = usePathname();
  return (
    <NavLinks
      isActive={(href) => pathname === href || pathname.startsWith(`${href}/`)}
      counts={counts}
      isAdmin={isAdmin}
    />
  );
}

// Same links without the highlight or counts, shown for a moment while they load.
export function MainNavFallback() {
  return <NavLinks isActive={() => false} counts={{}} isAdmin={false} />;
}

function NavLinks({
  isActive,
  counts,
  isAdmin,
}: {
  isActive: (href: string) => boolean;
  counts: Counts;
  isAdmin: boolean;
}) {
  const items = isAdmin ? [...NAV_ITEMS, ...ADMIN_ITEMS] : NAV_ITEMS;
  return (
    <nav aria-label="Main" className="flex gap-px md:flex-col">
      {items.map(({ href, label, icon: Icon }) => {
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
