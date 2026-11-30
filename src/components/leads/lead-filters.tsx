import Link from "next/link";

import { EVENT_LABELS } from "@/components/leads/analysis-badges";
import { STATUS_LABELS } from "@/components/leads/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EventType, LeadStatus } from "@/generated/prisma/enums";
import type { LeadFilters as Filters } from "@/lib/validation/leads";

const selectClass =
  "h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

// A plain GET form: submitting it just changes the URL (?status=NEW&event=...), and the server
// page reads the filters from there. No client JavaScript or state needed.
export function LeadFilters({ filters, sources }: { filters: Filters; sources: string[] }) {
  return (
    <form method="get" action="/leads" className="flex flex-wrap items-end gap-3">
      {filters.searchId && <input type="hidden" name="search" value={filters.searchId} />}

      <Field label="Search">
        <Input
          name="q"
          defaultValue={filters.q}
          placeholder="Text or author"
          className="h-9 w-48"
        />
      </Field>
      <Field label="Status">
        <select name="status" defaultValue={filters.status ?? ""} className={selectClass}>
          <option value="">All</option>
          {Object.values(LeadStatus).map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Event">
        <select name="event" defaultValue={filters.eventType ?? ""} className={selectClass}>
          <option value="">All</option>
          {Object.values(EventType).map((type) => (
            <option key={type} value={type}>
              {EVENT_LABELS[type]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Source">
        <select name="source" defaultValue={filters.source ?? ""} className={selectClass}>
          <option value="">All</option>
          {sources.map((source) => (
            <option key={source} value={source} className="capitalize">
              {source}
            </option>
          ))}
        </select>
      </Field>
      <label className="flex h-9 items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="hidden"
          value="1"
          defaultChecked={filters.showHidden}
          className="size-4 accent-foreground"
        />
        Show hidden / low confidence
      </label>

      <div className="flex gap-2">
        <Button type="submit" size="sm" className="h-9">
          Apply
        </Button>
        <Button asChild type="button" variant="ghost" size="sm" className="h-9">
          <Link href={filters.searchId ? `/leads?search=${filters.searchId}` : "/leads"}>
            Clear
          </Link>
        </Button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1.5 text-xs text-muted-foreground">
      {label}
      {children}
    </label>
  );
}
