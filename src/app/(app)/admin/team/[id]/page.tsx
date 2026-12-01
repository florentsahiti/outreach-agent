import {
  CheckIcon,
  MessageCircleReplyIcon,
  SearchIcon,
  SendIcon,
  ThumbsDownIcon,
  TrophyIcon,
  XIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ActiveToggle } from "@/components/admin/active-toggle";
import { MemberForm, PasswordForm } from "@/components/admin/member-form";
import {
  InactiveBadge,
  PeriodTabs,
  RoleBadge,
  Stat,
  StatStrip,
} from "@/components/admin/team-bits";
import { Initials } from "@/components/layout/brand";
import { Notice, Page, Panel } from "@/components/layout/page";
import { type ActivityItem, getMember, getRecentActivity } from "@/lib/admin/team";
import { formatAgo, initialsOf, pluralize } from "@/lib/format";
import { requireAdmin } from "@/lib/session";
import { parsePeriod, periodStart } from "@/lib/validation/admin";

export const metadata: Metadata = { title: "Team member · Warmline" };

// /admin/team/[id]: one person's dashboard (numbers for the period, latest activity) and
// the controls to edit, reset the password, or deactivate them. Admins only.
export default function MemberPage({ params, searchParams }: PageProps<"/admin/team/[id]">) {
  return (
    <Page className="max-w-4xl">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px]">
        <Link
          href="/admin/team"
          className="font-medium text-muted-foreground hover:text-foreground"
        >
          Team
        </Link>
        <span className="text-muted-foreground" aria-hidden="true">
          /
        </span>
        <span className="font-semibold">Member</span>
      </nav>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-muted" />}>
        <MemberDetail params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function MemberDetail({ params, searchParams }: PageProps<"/admin/team/[id]">) {
  const admin = await requireAdmin();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const period = parsePeriod(query.period);

  const [member, activity] = await Promise.all([
    getMember(id, periodStart(period)),
    getRecentActivity(id),
  ]);
  if (!member) notFound();

  const isSelf = member.id === admin.id;
  const now = new Date();
  const { stats } = member;

  return (
    <>
      {query.created === "1" && (
        <Notice tone="info">
          {member.name} can now log in with {member.email} and the password you set.
        </Notice>
      )}

      <header className="flex flex-wrap items-center gap-3">
        <Initials text={initialsOf(member.name || member.email)} className="size-10 text-sm" />
        <div className="flex min-w-0 flex-col">
          <h1 className="flex items-center gap-2 text-xl leading-7 font-semibold tracking-[-0.01em]">
            {member.name}
            <RoleBadge role={member.role} />
            {!member.active && <InactiveBadge />}
          </h1>
          <span className="text-[13px] text-muted-foreground">
            {member.email} · added {formatAgo(member.createdAt, now)}
          </span>
        </div>
        <div className="ml-auto">
          <PeriodTabs
            current={period}
            hrefFor={(p) => (p === "30d" ? `/admin/team/${id}` : `/admin/team/${id}?period=${p}`)}
          />
        </div>
      </header>

      <StatStrip>
        <Stat label="Searches" value={stats.searches} />
        <Stat label="Leads found" value={stats.leadsFound} />
        <Stat label="Approved" value={stats.approved} />
        <Stat label="Rejected" value={stats.rejected} />
        <Stat label="Contacted" value={stats.contacted} />
        <Stat label="Replied" value={stats.replied} />
        <Stat label="Won" value={stats.won} />
      </StatStrip>

      <Panel className="flex flex-col gap-3 p-4 sm:p-5">
        <h2 className="text-[15px] font-semibold">Recent activity</h2>
        {activity.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">Nothing yet.</p>
        ) : (
          <ol className="flex flex-col">
            {activity.map((item) => (
              <ActivityLine
                key={`${item.kind}-${"searchId" in item ? item.searchId : item.postId}-${item.at.getTime()}`}
                item={item}
                now={now}
              />
            ))}
          </ol>
        )}
      </Panel>

      <Panel className="flex flex-col gap-4 p-4 sm:p-5">
        <h2 className="text-[15px] font-semibold">Details</h2>
        <MemberForm member={member} isSelf={isSelf} />
      </Panel>

      <Panel className="flex flex-col gap-3 p-4 sm:p-5">
        <h2 className="text-[15px] font-semibold">Password</h2>
        <p className="text-[13px] text-muted-foreground">
          There&apos;s no email reset, so if they forget it, set a new one here.
        </p>
        <PasswordForm memberId={member.id} />
      </Panel>

      {!isSelf && (
        <Panel className="flex flex-col gap-3 p-4 sm:p-5">
          <h2 className="text-[15px] font-semibold">
            {member.active ? "Deactivate" : "Deactivated"}
          </h2>
          <p className="text-[13px] text-muted-foreground">
            {member.active
              ? "They're logged out and can't log in again. Their searches, approvals and numbers stay, and you can reactivate them at any time."
              : "This account can't log in. Its history is kept."}
          </p>
          <ActiveToggle memberId={member.id} name={member.name} active={member.active} />
        </Panel>
      )}
    </>
  );
}

function ActivityLine({ item, now }: { item: ActivityItem; now: Date }) {
  const { icon, text, href } = describe(item);
  return (
    <li className="flex items-center gap-3 border-t py-2 text-[13px] first:border-t-0">
      <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground">
        {icon}
      </span>
      <Link href={href} className="min-w-0 flex-1 truncate hover:text-primary">
        {text}
      </Link>
      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
        {formatAgo(item.at, now)}
      </span>
    </li>
  );
}

function describe(item: ActivityItem) {
  const iconClass = "size-3.5";
  switch (item.kind) {
    case "search":
      return {
        icon: <SearchIcon className={iconClass} aria-hidden="true" />,
        text: `Searched "${item.keywords.join(", ")}" · ${pluralize(item.found, "new lead")}`,
        href: `/leads?search=${item.searchId}`,
      };
    case "review":
      return item.status === "REJECTED"
        ? {
            icon: <XIcon className={iconClass} aria-hidden="true" />,
            text: `Rejected ${item.author}`,
            href: `/leads/${item.postId}`,
          }
        : {
            icon: <CheckIcon className={iconClass} aria-hidden="true" />,
            text: `Approved a reply to ${item.author}`,
            href: `/leads/${item.postId}`,
          };
    case "contacted":
      return {
        icon: <SendIcon className={iconClass} aria-hidden="true" />,
        text: `Sent a reply to ${item.author}`,
        href: `/leads/${item.postId}`,
      };
    case "replied":
      return {
        icon: <MessageCircleReplyIcon className={iconClass} aria-hidden="true" />,
        text: `${item.author} answered`,
        href: `/leads/${item.postId}`,
      };
    case "closed":
      return item.won
        ? {
            icon: <TrophyIcon className={iconClass} aria-hidden="true" />,
            text: `Won ${item.author}`,
            href: `/leads/${item.postId}`,
          }
        : {
            icon: <ThumbsDownIcon className={iconClass} aria-hidden="true" />,
            text: `${item.author} wasn't interested`,
            href: `/leads/${item.postId}`,
          };
  }
}
