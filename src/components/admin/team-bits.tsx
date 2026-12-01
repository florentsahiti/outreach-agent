import Link from "next/link";

import { badgeBase } from "@/components/leads/analysis-badges";
import { cn } from "@/lib/utils";
import { type Period, PERIODS } from "@/lib/validation/admin";

// Small shared pieces of the admin team pages.

export function RoleBadge({ role }: { role: string }) {
  if (role !== "admin") return null; // workers are the default, no badge needed
  return <span className={cn(badgeBase, "border-tint-border bg-tint text-primary")}>Admin</span>;
}

export function InactiveBadge() {
  return (
    <span className={cn(badgeBase, "border-border bg-secondary text-muted-foreground")}>
      Deactivated
    </span>
  );
}

// "Last 7 days / Last 30 days / All time" as links that keep the rest of the URL.
export function PeriodTabs({
  current,
  hrefFor,
}: {
  current: Period;
  hrefFor: (period: Period) => string;
}) {
  return (
    <nav aria-label="Period" className="inline-flex gap-0.5 rounded-md bg-secondary p-0.5">
      {(Object.keys(PERIODS) as Period[]).map((period) => (
        <Link
          key={period}
          href={hrefFor(period)}
          aria-current={period === current ? "page" : undefined}
          className={cn(
            "rounded-sm px-2.5 py-1 text-[13px] font-medium transition-colors duration-100",
            period === current
              ? "bg-card text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {PERIODS[period].label}
        </Link>
      ))}
    </nav>
  );
}

// One number with its label, used in the stat strips.
export function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="flex flex-[1_1_140px] flex-col gap-0.5 px-3.5 py-2.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span className="flex items-baseline gap-2">
        <span className="text-xl font-semibold tabular-nums">{value}</span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </span>
    </div>
  );
}

export function StatStrip({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap divide-x overflow-hidden rounded-lg border bg-card">
      {children}
    </div>
  );
}
