import { UserPlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import {
  InactiveBadge,
  PeriodTabs,
  RoleBadge,
  Stat,
  StatStrip,
} from "@/components/admin/team-bits";
import { Initials } from "@/components/layout/brand";
import { Page, PageHeader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { getTeam, sumStats, type TeamMember } from "@/lib/admin/team";
import { formatAgo, initialsOf } from "@/lib/format";
import { requireAdmin } from "@/lib/session";
import { type Period, parsePeriod, periodStart } from "@/lib/validation/admin";

export const metadata: Metadata = { title: "Team · Warmline" };

type SearchParams = PageProps<"/admin/team">["searchParams"];

const COLUMNS =
  "grid grid-cols-[minmax(220px,2fr)_repeat(7,minmax(64px,1fr))_96px] items-center gap-4 px-3.5";

// /admin/team: what each person did in the chosen period, plus team totals. Admins only;
// anyone else gets a 404 (requireAdmin). Rows open the member's own page.
export default function TeamPage({ searchParams }: PageProps<"/admin/team">) {
  return (
    <Page>
      <PageHeader
        title="Team"
        description="What each person found, approved, contacted and won. Add, edit or deactivate accounts."
        actions={
          <Button asChild size="sm">
            <Link href="/admin/team/new">
              <UserPlusIcon aria-hidden="true" />
              Add member
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<div className="h-80 animate-pulse rounded-lg bg-muted" />}>
        <TeamDashboard searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function TeamDashboard({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const period = parsePeriod(params.period);
  const showInactive = params.inactive === "1";

  const team = await getTeam(periodStart(period));
  const totals = sumStats(team);
  const inactiveCount = team.filter((m) => !m.active).length;
  const shown = showInactive ? team : team.filter((m) => m.active);
  const now = new Date();

  const hrefFor = (next: { period?: Period; inactive?: boolean }) => {
    const query = new URLSearchParams();
    const p = next.period ?? period;
    if (p !== "30d") query.set("period", p);
    if (next.inactive ?? showInactive) query.set("inactive", "1");
    const qs = query.toString();
    return qs ? `/admin/team?${qs}` : "/admin/team";
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PeriodTabs current={period} hrefFor={(p) => hrefFor({ period: p })} />
        {inactiveCount > 0 && (
          <Link
            href={hrefFor({ inactive: !showInactive })}
            className="text-[13px] font-medium text-primary hover:text-primary-hover"
          >
            {showInactive ? "Hide deactivated" : `Show deactivated (${inactiveCount})`}
          </Link>
        )}
      </div>

      <StatStrip>
        <Stat label="Searches" value={totals.searches} />
        <Stat label="Leads found" value={totals.leadsFound} />
        <Stat label="Approved" value={totals.approved} />
        <Stat label="Rejected" value={totals.rejected} />
        <Stat label="Contacted" value={totals.contacted} />
        <Stat label="Replied" value={totals.replied} />
        <Stat label="Won" value={totals.won} />
      </StatStrip>

      <div className="overflow-x-auto rounded-lg border bg-card">
        <div role="table" aria-label="Team members" className="min-w-[980px]">
          <div
            role="row"
            className={`${COLUMNS} h-[34px] border-b bg-subtle text-xs font-medium text-muted-foreground`}
          >
            {[
              "Member",
              "Searches",
              "Leads found",
              "Approved",
              "Rejected",
              "Contacted",
              "Replied",
              "Won",
              "Last active",
            ].map((name) => (
              <div key={name} role="columnheader">
                {name}
              </div>
            ))}
          </div>
          {shown.map((member) => (
            <MemberRow key={member.id} member={member} now={now} period={period} />
          ))}
        </div>
      </div>
    </>
  );
}

function MemberRow({ member, now, period }: { member: TeamMember; now: Date; period: Period }) {
  const { stats } = member;
  return (
    <Link
      href={
        period === "30d" ? `/admin/team/${member.id}` : `/admin/team/${member.id}?period=${period}`
      }
      role="row"
      className={`${COLUMNS} min-h-[52px] border-b py-2 transition-colors duration-100 last:border-b-0 hover:bg-subtle ${member.active ? "" : "opacity-60"}`}
    >
      <div role="cell" className="flex min-w-0 items-center gap-2">
        <Initials text={initialsOf(member.name || member.email)} />
        <div className="flex min-w-0 flex-col">
          <span className="flex items-center gap-1.5 truncate text-[13px] font-semibold">
            {member.name}
            <RoleBadge role={member.role} />
            {!member.active && <InactiveBadge />}
          </span>
          <span className="truncate text-xs text-muted-foreground">{member.email}</span>
        </div>
      </div>
      {[
        stats.searches,
        stats.leadsFound,
        stats.approved,
        stats.rejected,
        stats.contacted,
        stats.replied,
        stats.won,
      ].map((value, i) => (
        <div key={i} role="cell" className="text-[13px] tabular-nums">
          {value}
        </div>
      ))}
      <div role="cell" className="text-xs text-muted-foreground tabular-nums">
        {stats.lastActiveAt ? formatAgo(stats.lastActiveAt, now) : "–"}
      </div>
    </Link>
  );
}
