import Link from "next/link";
import { Suspense } from "react";

import { AuthGate } from "@/components/layout/auth-gate";
import { MainNav, MainNavFallback } from "@/components/layout/main-nav";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { UserMenu } from "@/components/layout/user-menu";

// Layout for every logged-in page (/search, /leads...).
// With Cache Components, anything that reads the session cookie must sit inside <Suspense>.
// The header shell renders instantly; the user's email and the page itself stream in.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-6">
            <Link href="/search" className="font-serif text-lg tracking-tight">
              Outreach Agent
            </Link>
            <Suspense fallback={<MainNavFallback />}>
              <MainNav />
            </Suspense>
          </div>
          <Suspense fallback={<div className="h-8 w-40 animate-pulse rounded-md bg-muted" />}>
            <UserMenu />
          </Suspense>
        </div>
      </header>
      <Suspense fallback={<PageSkeleton />}>
        <AuthGate>{children}</AuthGate>
      </Suspense>
    </div>
  );
}
