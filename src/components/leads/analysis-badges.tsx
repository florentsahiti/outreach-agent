import {
  BabyIcon,
  CircleHelpIcon,
  FlowerIcon,
  GemIcon,
  HouseIcon,
  type LucideIcon,
  SparklesIcon,
  StoreIcon,
  TriangleAlertIcon,
} from "lucide-react";

import type { EventType } from "@/generated/prisma/enums";
import { MIN_CONFIDENCE } from "@/lib/leads/constants";
import { cn } from "@/lib/utils";

export const EVENT_LABELS: Record<EventType, string> = {
  NEW_BABY: "New baby",
  NEW_HOME: "New home",
  LOSS_OF_PARENT: "Loss of a parent",
  NEW_BUSINESS: "New business",
  MARRIAGE: "Marriage",
  OTHER: "Other life event",
  NONE: "Not a life event",
};

// Event tags stay muted: a soft tint per event so they're easy to tell apart, never loud.
// In dark mode they share one faint background and keep a lighter version of their color.
// (Loss of a parent is deliberately plain gray.)
const EVENT_STYLES: Record<EventType, { icon: LucideIcon; className: string }> = {
  NEW_BABY: {
    icon: BabyIcon,
    className:
      "border-[#d8e2ec] bg-[#eef3f8] text-[#3d5a75] dark:border-white/10 dark:bg-white/5 dark:text-[#9db8d3]",
  },
  NEW_HOME: {
    icon: HouseIcon,
    className:
      "border-[#d6e3da] bg-[#eef4f0] text-[#3f5e4c] dark:border-white/10 dark:bg-white/5 dark:text-[#9cc2a9]",
  },
  NEW_BUSINESS: {
    icon: StoreIcon,
    className:
      "border-[#e3ded3] bg-[#f3f1ec] text-[#5e5340] dark:border-white/10 dark:bg-white/5 dark:text-[#c9b996]",
  },
  MARRIAGE: {
    icon: GemIcon,
    className:
      "border-[#e8d9db] bg-[#f6eff0] text-[#6e4a4e] dark:border-white/10 dark:bg-white/5 dark:text-[#d0a8ad]",
  },
  LOSS_OF_PARENT: {
    icon: FlowerIcon,
    className:
      "border-[#e1e4e8] bg-[#f2f3f4] text-muted-foreground dark:border-white/10 dark:bg-white/5",
  },
  OTHER: {
    icon: SparklesIcon,
    className:
      "border-[#e1e4e8] bg-[#f2f3f4] text-muted-foreground dark:border-white/10 dark:bg-white/5",
  },
  NONE: {
    icon: CircleHelpIcon,
    className:
      "border-[#e1e4e8] bg-[#f2f3f4] text-muted-foreground dark:border-white/10 dark:bg-white/5",
  },
};

// 20px high, 4px radius: the shared shape of every small badge.
export const badgeBase =
  "inline-flex h-5 items-center gap-[5px] whitespace-nowrap rounded-sm border px-1.5 text-xs leading-none font-medium";

export function EventBadge({ eventType }: { eventType: EventType }) {
  const { icon: Icon, className } = EVENT_STYLES[eventType];
  return (
    <span className={cn(badgeBase, className)}>
      <Icon className="size-3" aria-hidden="true" />
      {EVENT_LABELS[eventType]}
    </span>
  );
}

const SENSITIVE_HINT = "Bereavement or hardship. Offer condolences only. Do not pitch.";

// Amber: the reviewer must take extra care. The title gives the reason on hover.
export function SensitiveBadge() {
  return (
    <span
      title={SENSITIVE_HINT}
      className={cn(
        badgeBase,
        "cursor-help border-warning-border bg-warning-soft text-warning-foreground",
      )}
    >
      <TriangleAlertIcon className="size-3" aria-hidden="true" />
      Sensitive
      <span className="sr-only">: {SENSITIVE_HINT}</span>
    </span>
  );
}

// High from 75%, medium from the visibility threshold (60%), low below it.
export function confidenceLevel(confidence: number): "high" | "medium" | "low" {
  if (confidence >= 0.75) return "high";
  if (confidence >= MIN_CONFIDENCE) return "medium";
  return "low";
}

const CONFIDENCE_STYLES = {
  high: { text: "text-success-foreground", bar: "bg-success" },
  medium: { text: "text-warning-foreground", bar: "bg-warning" },
  low: { text: "text-muted-foreground", bar: "bg-neutral" },
};

// A 32px bar plus the percentage. Color says high / medium / low at a glance.
export function ConfidencePill({ confidence }: { confidence: number }) {
  const percent = Math.round(confidence * 100);
  const level = confidenceLevel(confidence);
  const styles = CONFIDENCE_STYLES[level];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium tabular-nums",
        styles.text,
      )}
      title="How sure the AI is about the event type"
    >
      <span
        aria-hidden="true"
        className="inline-block h-1 w-8 overflow-hidden rounded-[2px] bg-secondary"
      >
        <span className={cn("block h-1", styles.bar)} style={{ width: `${percent}%` }} />
      </span>
      <span className="min-w-7">{percent}%</span>
      <span className="sr-only">{level} confidence</span>
    </span>
  );
}

type Analysis = {
  isLifeEvent: boolean;
  eventType: EventType;
  confidence: number;
  sensitive: boolean;
  failed: boolean;
};

// Everything the AI said about a post, in one row: event, sensitive, confidence.
// Also covers "not analyzed yet" and "analysis failed".
export function AnalysisBadges({ analysis }: { analysis: Analysis | null }) {
  if (!analysis) {
    return (
      <span className={cn(badgeBase, "border-border bg-secondary text-muted-foreground")}>
        Not analyzed
      </span>
    );
  }
  if (analysis.failed) {
    return (
      <span
        className={cn(badgeBase, "border-warning-border bg-warning-soft text-warning-foreground")}
      >
        Analysis failed
      </span>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <EventBadge eventType={analysis.eventType} />
      {analysis.sensitive && <SensitiveBadge />}
      <ConfidencePill confidence={analysis.confidence} />
    </span>
  );
}
