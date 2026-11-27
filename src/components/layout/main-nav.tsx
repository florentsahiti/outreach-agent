"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { href: "/search", label: "Search" },
  { href: "/leads", label: "Leads" },
];

const linkClass = "rounded-md px-2.5 py-1.5 text-sm transition-colors";

// Highlights the current page. usePathname() counts as request data on dynamic routes
// like /leads/[id], so the layout renders this inside <Suspense> with MainNavFallback.
export function MainNav() {
  const pathname = usePathname();
  return (
    <nav className="flex items-center gap-1">
      {NAV_ITEMS.map(({ href, label }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              linkClass,
              active ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

// Same links without the highlight, shown for a moment while the path is resolved.
export function MainNavFallback() {
  return (
    <nav className="flex items-center gap-1">
      {NAV_ITEMS.map(({ href, label }) => (
        <Link key={href} href={href} className={cn(linkClass, "text-muted-foreground")}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
