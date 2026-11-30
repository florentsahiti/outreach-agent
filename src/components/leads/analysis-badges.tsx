import { Badge } from "@/components/ui/badge";
import type { EventType } from "@/generated/prisma/enums";
import { MIN_CONFIDENCE } from "@/lib/leads/constants";
import { cn } from "@/lib/utils";

export const EVENT_LABELS: Record<EventType, string> = {
  NEW_BABY: "New baby",
  NEW_HOME: "New home",
  LOSS_OF_PARENT: "Loss of parent",
  NEW_BUSINESS: "New business",
  MARRIAGE: "Marriage",
  OTHER: "Other life event",
  NONE: "Not a life event",
};

// Muted pastels (minimalist-ui skill): color is only used for meaning.
const pill = "rounded-full border-0 px-2.5 text-[11px] font-medium tracking-wide uppercase";

type Analysis = {
  isLifeEvent: boolean;
  eventType: EventType;
  confidence: number;
  sensitive: boolean;
  failed: boolean;
};

export function AnalysisBadges({ analysis }: { analysis: Analysis | null }) {
  if (!analysis) {
    return <Badge className={cn(pill, "bg-secondary text-muted-foreground")}>Not analyzed</Badge>;
  }
  if (analysis.failed) {
    return <Badge className={cn(pill, "bg-[#fbf3db] text-[#956400]")}>Analysis failed</Badge>;
  }

  const lowConfidence = analysis.confidence < MIN_CONFIDENCE;
  return (
    <>
      <Badge
        className={cn(
          pill,
          analysis.isLifeEvent && !lowConfidence
            ? "bg-[#edf3ec] text-[#346538]"
            : "bg-secondary text-muted-foreground",
        )}
      >
        {EVENT_LABELS[analysis.eventType]}
      </Badge>
      <span
        className="font-mono text-xs text-muted-foreground"
        title="How sure the AI is about the event type"
      >
        {Math.round(analysis.confidence * 100)}%
      </span>
      {analysis.sensitive && (
        <Badge className={cn(pill, "bg-[#fdebec] text-[#9f2f2d]")}>Sensitive</Badge>
      )}
    </>
  );
}
