import { LeadStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { isAdmin, ROLES, type Role } from "@/lib/roles";

// Numbers for the admin's team dashboard. What each one means:
//   searches   - searches the person ran
//   leadsFound - posts their searches found first (a post found again later counts once, for
//                whoever found it first, same as everywhere else in the app)
//   approved   - leads they approved (still approved, or since marked contacted by anyone)
//   rejected   - leads they rejected
//   contacted  - leads they marked as contacted (they posted the reply themselves)
// `since` limits every count to the period (by when the search ran, or when the lead was
// approved / rejected / contacted). null = all time.

export type MemberStats = {
  searches: number;
  leadsFound: number;
  approved: number;
  rejected: number;
  contacted: number;
  lastActiveAt: Date | null;
};

export type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  createdAt: Date;
  stats: MemberStats;
};

type MemberRow = {
  id: string;
  name: string;
  email: string;
  role: string | null;
  banned: boolean | null;
  createdAt: Date;
};

// The raw grouped rows from the database, already shaped per user.
export type ActivityRows = {
  searches: { userId: string; count: number; last: Date | null }[];
  found: { userId: string; count: number }[];
  reviews: { userId: string; status: LeadStatus; count: number; last: Date | null }[];
  contacted: { userId: string; count: number; last: Date | null }[];
};

export const EMPTY_STATS: MemberStats = {
  searches: 0,
  leadsFound: 0,
  approved: 0,
  rejected: 0,
  contacted: 0,
  lastActiveAt: null,
};

function latest(a: Date | null, b: Date | null): Date | null {
  if (!a) return b;
  if (!b) return a;
  return a > b ? a : b;
}

// Pure: combines the users and the grouped activity rows into one row per member.
// Kept apart from the queries so it can be unit tested without a database.
export function buildTeamStats(users: MemberRow[], rows: ActivityRows): TeamMember[] {
  const stats = new Map<string, MemberStats>(users.map((u) => [u.id, { ...EMPTY_STATS }]));
  const get = (userId: string) => stats.get(userId);

  for (const row of rows.searches) {
    const s = get(row.userId);
    if (!s) continue;
    s.searches += row.count;
    s.lastActiveAt = latest(s.lastActiveAt, row.last);
  }
  for (const row of rows.found) {
    const s = get(row.userId);
    if (s) s.leadsFound += row.count;
  }
  for (const row of rows.reviews) {
    const s = get(row.userId);
    if (!s) continue;
    // Approved and later contacted (by anyone) still counts as approved by the reviewer.
    if (row.status === LeadStatus.APPROVED || row.status === LeadStatus.CONTACTED) {
      s.approved += row.count;
    } else if (row.status === LeadStatus.REJECTED) {
      s.rejected += row.count;
    }
    s.lastActiveAt = latest(s.lastActiveAt, row.last);
  }
  for (const row of rows.contacted) {
    const s = get(row.userId);
    if (!s) continue;
    s.contacted += row.count;
    s.lastActiveAt = latest(s.lastActiveAt, row.last);
  }

  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: isAdmin(u.role) ? ROLES.ADMIN : ROLES.WORKER,
    active: !u.banned,
    createdAt: u.createdAt,
    stats: stats.get(u.id)!,
  }));
}

// Team totals for the strip above the table.
export function sumStats(members: TeamMember[]): Omit<MemberStats, "lastActiveAt"> {
  return members.reduce(
    (sum, { stats }) => ({
      searches: sum.searches + stats.searches,
      leadsFound: sum.leadsFound + stats.leadsFound,
      approved: sum.approved + stats.approved,
      rejected: sum.rejected + stats.rejected,
      contacted: sum.contacted + stats.contacted,
    }),
    { searches: 0, leadsFound: 0, approved: 0, rejected: 0, contacted: 0 },
  );
}

const MEMBER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  banned: true,
  createdAt: true,
} as const;

// Grouped counts, optionally for one user only. Four small queries in parallel instead of
// one per member.
async function loadActivity(since: Date | null, userId?: string): Promise<ActivityRows> {
  const after = since ? { gte: since } : undefined;
  const reviewStatuses = [LeadStatus.APPROVED, LeadStatus.CONTACTED, LeadStatus.REJECTED];

  const [searches, found, reviews, contacted] = await Promise.all([
    db.search.groupBy({
      by: ["userId"],
      where: { ...(userId ? { userId } : {}), ...(after ? { createdAt: after } : {}) },
      _count: true,
      _max: { createdAt: true },
    }),
    // Posts are grouped by search, then added up per user in JS (Prisma can't group by a
    // field of a related table).
    db.search.findMany({
      where: { ...(userId ? { userId } : {}), ...(after ? { createdAt: after } : {}) },
      select: { userId: true, _count: { select: { posts: true } } },
    }),
    db.post.groupBy({
      by: ["reviewedById", "status"],
      where: {
        reviewedById: userId ?? { not: null },
        status: { in: reviewStatuses },
        ...(after ? { reviewedAt: after } : {}),
      },
      _count: true,
      _max: { reviewedAt: true },
    }),
    db.post.groupBy({
      by: ["contactedById"],
      where: { contactedById: userId ?? { not: null }, ...(after ? { contactedAt: after } : {}) },
      _count: true,
      _max: { contactedAt: true },
    }),
  ]);

  return {
    searches: searches.map((r) => ({ userId: r.userId, count: r._count, last: r._max.createdAt })),
    found: found.map((r) => ({ userId: r.userId, count: r._count.posts })),
    reviews: reviews.map((r) => ({
      userId: r.reviewedById!,
      status: r.status,
      count: r._count,
      last: r._max.reviewedAt,
    })),
    contacted: contacted.map((r) => ({
      userId: r.contactedById!,
      count: r._count,
      last: r._max.contactedAt,
    })),
  };
}

export async function getTeam(since: Date | null): Promise<TeamMember[]> {
  const [users, activity] = await Promise.all([
    db.user.findMany({ select: MEMBER_SELECT, orderBy: { createdAt: "asc" } }),
    loadActivity(since),
  ]);
  return buildTeamStats(users, activity);
}

// One member with their numbers, or null if the id doesn't exist.
export async function getMember(id: string, since: Date | null): Promise<TeamMember | null> {
  const [user, activity] = await Promise.all([
    db.user.findUnique({ where: { id }, select: MEMBER_SELECT }),
    loadActivity(since, id),
  ]);
  return user ? buildTeamStats([user], activity)[0] : null;
}

export type ActivityItem =
  | { kind: "search"; at: Date; keywords: string[]; found: number; searchId: string }
  | { kind: "review"; at: Date; status: LeadStatus; postId: string; author: string }
  | { kind: "contacted"; at: Date; postId: string; author: string };

// The member's latest actions, newest first: searches, approvals/rejections, contacts.
export async function getRecentActivity(userId: string, take = 12): Promise<ActivityItem[]> {
  const [searches, reviews, contacted] = await Promise.all([
    db.search.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take,
      select: { id: true, keywords: true, createdAt: true, _count: { select: { posts: true } } },
    }),
    db.post.findMany({
      where: { reviewedById: userId, reviewedAt: { not: null }, status: { not: LeadStatus.NEW } },
      orderBy: { reviewedAt: "desc" },
      take,
      select: { id: true, status: true, reviewedAt: true, authorName: true, authorHandle: true },
    }),
    db.post.findMany({
      where: { contactedById: userId, contactedAt: { not: null } },
      orderBy: { contactedAt: "desc" },
      take,
      select: { id: true, contactedAt: true, authorName: true, authorHandle: true },
    }),
  ]);

  const items: ActivityItem[] = [
    ...searches.map((s) => ({
      kind: "search" as const,
      at: s.createdAt,
      keywords: s.keywords,
      found: s._count.posts,
      searchId: s.id,
    })),
    ...reviews.map((p) => ({
      kind: "review" as const,
      at: p.reviewedAt!,
      // A contacted lead was approved first; show it as the approval it was.
      status: p.status === LeadStatus.CONTACTED ? LeadStatus.APPROVED : p.status,
      postId: p.id,
      author: p.authorName?.trim() || p.authorHandle,
    })),
    ...contacted.map((p) => ({
      kind: "contacted" as const,
      at: p.contactedAt!,
      postId: p.id,
      author: p.authorName?.trim() || p.authorHandle,
    })),
  ];
  return items.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, take);
}
