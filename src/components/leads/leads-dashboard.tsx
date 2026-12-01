import Link from "next/link";

import { LeadStatus } from "@/generated/prisma/enums";
import { getDashboardCounts } from "@/lib/leads/queries";
import { getCurrentUser } from "@/lib/session";
import { cn } from "@/lib/utils";

const TABS: { status: LeadStatus | null; label: string; hint: string }[] = [
  { status: LeadStatus.NEW, label: "New", hint: "to review" },
  { status: LeadStatus.APPROVED, label: "Approved", hint: "ready to send" },
  { status: LeadStatus.CONTACTED, label: "Contacted", hint: "awaiting answer" },
  { status: LeadStatus.REPLIED, label: "Replied", hint: "in conversation" },
  { status: LeadStatus.WON, label: "Won", hint: "clients" },
  { status: null, label: "All leads", hint: "all time" },
];

// The stat strip at the top of /leads: team-wide counts that double as tabs. Clicking one
// filters the table to that status; the current one is underlined in blue.
export async function LeadsDashboard({ active }: { active: LeadStatus | undefined }) {
  // Check the session HERE, not only in the (app) layout: Next renders a layout and its page
  // in parallel, so the layout's check doesn't stop this component from reading the database.
  await getCurrentUser();
  const counts = await getDashboardCounts();

  return (
    <nav
      aria-label="Lead status"
      className="flex flex-wrap overflow-hidden rounded-lg border bg-card"
    >
      {TABS.map(({ status, label, hint }, i) => {
        const current = (status ?? undefined) === active;
        const value = status ? (counts.status[status] ?? 0) : counts.total;
        return (
          <Link
            key={label}
            // New is the default view; "All leads" needs ?status=all (see parseLeadFilters).
            href={status === LeadStatus.NEW ? "/leads" : `/leads?status=${status ?? "all"}`}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex flex-[1_1_160px] flex-col gap-0.5 px-3.5 py-2.5 transition-colors duration-100 hover:bg-subtle",
              i > 0 && "border-l",
              current && "shadow-[inset_0_-2px_0_var(--primary)]",
            )}
          >
            <span
              className={cn(
                "text-xs font-medium",
                current ? "text-primary" : "text-muted-foreground",
              )}
            >
              {label}
            </span>
            <span className="flex items-baseline gap-2">
              <span className="text-xl font-semibold tabular-nums">{value}</span>
              <span className="text-xs text-muted-foreground">{hint}</span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

export function LeadsDashboardSkeleton() {
  return <div className="h-[66px] animate-pulse rounded-lg bg-muted" aria-busy="true" />;
}
