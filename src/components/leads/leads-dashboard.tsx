import Link from "next/link";

import { EVENT_LABELS } from "@/components/leads/analysis-badges";
import { STATUS_LABELS } from "@/components/leads/status-badge";
import { EventType, LeadStatus } from "@/generated/prisma/enums";
import { getDashboardCounts } from "@/lib/leads/queries";

// Event types shown on the dashboard: the life events, not NONE.
const EVENTS = Object.values(EventType).filter((type) => type !== EventType.NONE);

// Counts per status and per event type, across the whole team. Each number is a link that
// filters the list below, so the dashboard is also a shortcut ("12 new" -> show me those).
export async function LeadsDashboard() {
  const counts = await getDashboardCounts();

  return (
    <section className="grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2">
      <Group title="By status">
        {Object.values(LeadStatus).map((status) => (
          <Count
            key={status}
            label={STATUS_LABELS[status]}
            value={counts.status[status] ?? 0}
            href={`/leads?status=${status}`}
          />
        ))}
      </Group>
      <Group title="Life events">
        {EVENTS.map((type) => (
          <Count
            key={type}
            label={EVENT_LABELS[type]}
            value={counts.event[type] ?? 0}
            href={`/leads?event=${type}`}
          />
        ))}
      </Group>
    </section>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid content-start gap-3 bg-card px-5 py-4">
      <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{title}</h2>
      <ul className="flex flex-wrap gap-x-6 gap-y-3">{children}</ul>
    </div>
  );
}

function Count({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <li>
      <Link href={href} className="group grid gap-0.5">
        <span className="font-mono text-2xl text-foreground">{value}</span>
        <span className="text-xs text-muted-foreground group-hover:text-foreground group-hover:underline">
          {label}
        </span>
      </Link>
    </li>
  );
}

export function LeadsDashboardSkeleton() {
  return <div className="h-[118px] animate-pulse rounded-lg bg-muted" aria-busy="true" />;
}
