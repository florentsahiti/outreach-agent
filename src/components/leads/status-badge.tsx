import { badgeBase } from "@/components/leads/analysis-badges";
import type { LeadStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

export const STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "New",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CONTACTED: "Contacted",
};

// Badge colors plus a small dot. Green = approved, blue = contacted, gray = new / rejected.
const STATUS_STYLES: Record<LeadStatus, { badge: string; dot: string }> = {
  NEW: { badge: "border-input bg-card text-foreground-soft", dot: "bg-neutral" },
  APPROVED: {
    badge: "border-success-border bg-success-soft text-success-foreground",
    dot: "bg-success",
  },
  REJECTED: {
    badge: "border-[#e1e4e8] bg-secondary text-muted-foreground dark:border-white/10",
    dot: "bg-[#a3abb4]",
  },
  CONTACTED: { badge: "border-tint-border bg-tint text-primary", dot: "bg-primary" },
};

export function StatusBadge({ status }: { status: LeadStatus }) {
  const styles = STATUS_STYLES[status];
  return (
    <span className={cn(badgeBase, styles.badge)}>
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", styles.dot)} />
      {STATUS_LABELS[status]}
    </span>
  );
}
