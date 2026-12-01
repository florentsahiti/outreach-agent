import { ChevronDownIcon, SearchIcon } from "lucide-react";
import Link from "next/link";

import { EVENT_LABELS } from "@/components/leads/analysis-badges";
import { AutoSubmitForm } from "@/components/leads/auto-submit-form";
import { STATUS_LABELS } from "@/components/leads/status-badge";
import { EventType, LeadStatus } from "@/generated/prisma/enums";
import { ALL_STATUSES, type LeadFilters as Filters } from "@/lib/validation/leads";

const pill =
  "relative inline-flex h-[30px] items-center rounded-md border border-input bg-card text-[13px] transition-colors duration-100 hover:bg-subtle focus-within:border-primary focus-within:ring-[3px] focus-within:ring-tint";

// The filter bar above the table. A GET form: changing a filter changes the URL
// (?status=NEW&event=...) and the server page reads the filters from there, so a filtered
// view can be bookmarked. Changing a filter always goes back to page 1 (no page field here).
export function LeadFilters({
  filters,
  sources,
  summary,
}: {
  filters: Filters;
  sources: string[];
  summary: React.ReactNode;
}) {
  // New is the default status (outside a search's results), so it doesn't count as a filter.
  const statusChanged = filters.searchId ? Boolean(filters.status) : filters.status !== "NEW";
  const active = Boolean(
    statusChanged || filters.eventType || filters.source || filters.q || filters.showHidden,
  );
  return (
    <AutoSubmitForm method="get" action="/leads" className="flex flex-wrap items-center gap-2">
      {filters.searchId && <input type="hidden" name="search" value={filters.searchId} />}

      <label className={`${pill} flex-[0_1_220px] gap-1.5 px-2`}>
        <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="sr-only">Filter leads</span>
        <input
          name="q"
          defaultValue={filters.q}
          placeholder="Filter by name or text"
          className="w-full bg-transparent outline-none placeholder:text-muted-foreground"
        />
      </label>

      {/* "All" must be sent as ?status=all here: an empty status means the default (New). */}
      <Select
        label="Status"
        name="status"
        value={filters.status ?? ALL_STATUSES}
        allValue={ALL_STATUSES}
      >
        {Object.values(LeadStatus).map((status) => (
          <option key={status} value={status}>
            {STATUS_LABELS[status]}
          </option>
        ))}
      </Select>
      <Select label="Event" name="event" value={filters.eventType}>
        {Object.values(EventType).map((type) => (
          <option key={type} value={type}>
            {EVENT_LABELS[type]}
          </option>
        ))}
      </Select>
      <Select label="Source" name="source" value={filters.source}>
        {sources.map((source) => (
          <option key={source} value={source}>
            {source.charAt(0).toUpperCase() + source.slice(1)}
          </option>
        ))}
      </Select>

      <label
        title="Posts the AI marked as not a life event, or with confidence under 60%"
        className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-foreground-soft"
      >
        <input
          type="checkbox"
          name="hidden"
          value="1"
          defaultChecked={filters.showHidden}
          className="size-4 accent-primary"
        />
        Show hidden
      </label>

      {active && (
        <Link
          href={filters.searchId ? `/leads?search=${filters.searchId}` : "/leads"}
          className="text-[13px] font-medium text-primary hover:text-primary-hover"
        >
          Clear filters
        </Link>
      )}

      {/* Lets keyboard users apply the text filter; selects apply on their own. */}
      <button type="submit" className="sr-only">
        Apply filters
      </button>

      <span className="ml-auto text-xs text-muted-foreground tabular-nums">{summary}</span>
    </AutoSubmitForm>
  );
}

// A native <select> dressed as "Status: New ⌄". Native keeps it accessible and JS-free;
// the visible text comes from the select itself (its background is transparent).
function Select({
  label,
  name,
  value,
  allValue = "",
  children,
}: {
  allValue?: string;
  label: string;
  name: string;
  value: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <label className={`${pill} pl-2.5`}>
      <span className="text-muted-foreground">{label}:</span>
      <select
        aria-label={label}
        name={name}
        defaultValue={value ?? ""}
        className="h-full cursor-pointer appearance-none bg-transparent pr-7 pl-1 font-medium outline-none"
      >
        <option value={allValue}>All</option>
        {children}
      </select>
      <ChevronDownIcon
        className="pointer-events-none absolute right-2 size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
    </label>
  );
}
