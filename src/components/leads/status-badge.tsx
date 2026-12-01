import { badgeBase } from "@/components/leads/analysis-badges";
import type { LeadStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

export const STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "New",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CONTACTED: "Contacted",
  REPLIED: "Replied",
  WON: "Won",
  LOST: "Not interested",
};

// Badge colors plus a small dot. Gray = new / rejected / not interested, green = approved,
// blue = in conversation (contacted, replied), solid green = won.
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
  REPLIED: { badge: "border-primary/40 bg-tint font-semibold text-primary", dot: "bg-primary" },
  WON: { badge: "border-success bg-success text-white", dot: "bg-white" },
  LOST: {
    badge: "border-[#e1e4e8] bg-secondary text-muted-foreground dark:border-white/10",
    dot: "bg-[#a3abb4]",
  },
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
