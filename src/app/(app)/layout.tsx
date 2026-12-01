import { Suspense } from "react";

import { AuthGate } from "@/components/layout/auth-gate";
import { Brand } from "@/components/layout/brand";
import { MainNavFallback } from "@/components/layout/main-nav";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { UserMenu, UserMenuSkeleton } from "@/components/layout/user-menu";

// Layout for every logged-in page (/search, /leads...): a white sidebar on the left (a top bar
// on phones) and the page on the gray background.
// With Cache Components, anything that reads the session cookie or the database must sit inside
// <Suspense>. The sidebar frame renders instantly; the counts, the user and the page stream in.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="flex shrink-0 items-center gap-3 border-b bg-sidebar px-2.5 py-2.5 md:sticky md:top-0 md:h-dvh md:w-56 md:flex-col md:items-stretch md:gap-5 md:border-r md:border-b-0 md:py-3.5">
        <Brand href="/leads" compact />
        <Suspense fallback={<MainNavFallback />}>
          <SidebarNav />
        </Suspense>
        <div className="ml-auto md:mt-auto md:ml-0 md:border-t md:px-2 md:pt-2.5">
          <Suspense fallback={<UserMenuSkeleton />}>
            <UserMenu />
          </Suspense>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Suspense fallback={<PageSkeleton />}>
          <AuthGate>{children}</AuthGate>
        </Suspense>
      </div>
    </div>
  );
}
