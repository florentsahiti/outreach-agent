import { Badge } from "@/components/ui/badge";
import type { LeadStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

export const STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "New",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CONTACTED: "Contacted",
};

const STATUS_COLORS: Record<LeadStatus, string> = {
  NEW: "bg-[#e1f3fe] text-[#1f6c9f]",
  APPROVED: "bg-[#edf3ec] text-[#346538]",
  REJECTED: "bg-secondary text-muted-foreground",
  CONTACTED: "bg-[#f3eefb] text-[#6940a5]",
};

export function StatusBadge({ status }: { status: LeadStatus }) {
  return (
    <Badge
      className={cn(
        "rounded-full border-0 px-2.5 text-[11px] font-medium tracking-wide uppercase",
        STATUS_COLORS[status],
      )}
    >
      {STATUS_LABELS[status]}
    </Badge>
  );
}
