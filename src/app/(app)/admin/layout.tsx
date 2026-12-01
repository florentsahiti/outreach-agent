import { Suspense } from "react";

import { PageSkeleton } from "@/components/layout/page-skeleton";
import { requireAdmin } from "@/lib/session";

// Every page under /admin renders only after this role check, so a worker sees a plain 404
// and nothing else (not even the page titles). The pages and the server actions check the
// role again themselves: a layout alone isn't a security boundary for actions.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}

async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}
