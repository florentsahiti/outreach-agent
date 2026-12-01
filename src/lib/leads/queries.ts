import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { MIN_CONFIDENCE } from "@/lib/leads/constants";
import type { LeadFilters } from "@/lib/validation/leads";

// Read-only queries for the leads pages. Leads are shared by the whole team, so there is no
// per-user filter here; callers must already have checked the session (getCurrentUser).

// "Hidden" = the AI looked at it and said "not a life event" or wasn't sure enough.
// Posts whose analysis FAILED (or hasn't run) stay visible, so a human still sees them.
const hiddenWhere: Prisma.PostWhereInput = {
  analysis: {
    is: {
      failed: false,
      OR: [{ isLifeEvent: false }, { confidence: { lt: MIN_CONFIDENCE } }],
    },
  },
};

// "Relevant" = passed classification: a life event the AI is sure enough about.
// Only these posts get an AI draft.
export const relevantWhere: Prisma.PostWhereInput = {
  analysis: {
    is: { failed: false, isLifeEvent: true, confidence: { gte: MIN_CONFIDENCE } },
  },
};

export async function getSearchSummary(searchId: string) {
  const search = await db.search.findUnique({
    where: { id: searchId },
    include: {
      user: { select: { email: true } },
      _count: { select: { posts: true } }, // posts this search saved first = "new"
    },
  });
  if (!search) return null;

  const [hidden, failed, drafted, analyzed, relevantCount] = await Promise.all([
    db.post.count({ where: { searchId, ...hiddenWhere } }),
    db.post.count({ where: { searchId, analysis: { is: { failed: true } } } }),
    db.post.count({ where: { searchId, drafts: { some: {} } } }),
    db.post.count({ where: { searchId, analysis: { isNot: null } } }),
    db.post.count({ where: { searchId, ...relevantWhere } }),
  ]);
  const newCount = search._count.posts;

  return {
    id: search.id,
    keywords: search.keywords,
    sources: search.sources,
    createdAt: search.createdAt,
    ranBy: search.user.email,
    usedSample: search.usedSample,
    failedSources: search.failedSources,
    found: search.resultCount,
    new: newCount,
    duplicates: search.resultCount - newCount,
    // AI results for the new posts
    relevant: relevantCount,
    hidden,
    analysisFailed: failed,
    drafted,
    // Background AI progress (see analyzeSearch): how many new posts have been classified,
    // and when it finished (null = still running, or stalled).
    analyzed,
    analyzedAt: search.analyzedAt,
  };
}

export type SearchSummary = NonNullable<Awaited<ReturnType<typeof getSearchSummary>>>;

export const LEADS_PAGE_SIZE = 25;

// One page of leads, newest first, narrowed by the filters from the URL (see
// validation/leads.ts), plus how many match in total (for "Showing 1-25 of 31" and paging).
export async function listLeads(filters: LeadFilters) {
  const where: Prisma.PostWhereInput = {
    AND: [filterWhere(filters), filters.showHidden ? {} : { NOT: hiddenWhere }],
  };

  const [leads, total] = await Promise.all([
    findLeads(where, (filters.page - 1) * LEADS_PAGE_SIZE),
    db.post.count({ where }),
  ]);
  return { leads, total, pageSize: LEADS_PAGE_SIZE };
}

function findLeads(where: Prisma.PostWhereInput, skip: number) {
  return db.post.findMany({
    where,
    // id as a tie-breaker, so paging is stable when two posts share a timestamp.
    orderBy: [{ postedAt: "desc" }, { id: "desc" }],
    skip,
    take: LEADS_PAGE_SIZE,
    select: {
      id: true,
      source: true,
      authorHandle: true,
      authorName: true,
      text: true,
      postedAt: true,
      status: true,
      analysis: {
        select: {
          isLifeEvent: true,
          eventType: true,
          confidence: true,
          sensitive: true,
          failed: true,
        },
      },
      _count: { select: { drafts: true } },
    },
  });
}

// How many posts the same filters hide (for the "N hidden, show them" line).
export async function countHiddenLeads(filters: LeadFilters) {
  return db.post.count({ where: { AND: [filterWhere(filters), hiddenWhere] } });
}

// Everything except the hidden switch, so the list and the hidden count use the same filters.
function filterWhere({
  searchId,
  status,
  eventType,
  source,
  q,
}: LeadFilters): Prisma.PostWhereInput {
  return {
    ...(searchId ? { searchId } : {}),
    ...(status ? { status } : {}),
    ...(source ? { source } : {}),
    ...(eventType ? { analysis: { is: { eventType } } } : {}),
    ...(q
      ? {
          OR: [
            { text: { contains: q, mode: "insensitive" } },
            { authorHandle: { contains: q, mode: "insensitive" } },
            { authorName: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
}

// Sources that actually have posts, for the source filter.
export async function listSources(): Promise<string[]> {
  const rows = await db.post.groupBy({ by: ["source"], orderBy: { source: "asc" } });
  return rows.map((row) => row.source);
}

// Everything the review page needs about one lead.
export async function getLead(id: string) {
  return db.post.findUnique({
    where: { id },
    include: {
      analysis: true,
      drafts: { orderBy: { createdAt: "desc" } }, // newest first; [0] is the current draft
      reviewedBy: { select: { email: true } },
      contactedBy: { select: { email: true } },
      repliedBy: { select: { email: true } },
      closedBy: { select: { email: true } },
    },
  });
}

export type LeadDetail = NonNullable<Awaited<ReturnType<typeof getLead>>>;

export type LeadListItem = Awaited<ReturnType<typeof findLeads>>[number];

// Team-wide numbers for the stat strip on /leads. Hidden posts (the AI said "not relevant")
// are left out, so NEW means "waiting for a person".
export async function getDashboardCounts() {
  const byStatus = await db.post.groupBy({
    by: ["status"],
    where: { NOT: hiddenWhere },
    _count: true,
  });
  const status = Object.fromEntries(byStatus.map((row) => [row.status, row._count]));
  const total = byStatus.reduce((sum, row) => sum + row._count, 0);
  return { status, total };
}

export type DashboardCounts = Awaited<ReturnType<typeof getDashboardCounts>>;

// Leads waiting for a person: NEW and not hidden by the AI. Shown next to "Leads" in the sidebar.
export async function countNewLeads() {
  return db.post.count({ where: { status: "NEW", NOT: hiddenWhere } });
}

// The user's own latest searches, for "Recent searches" on the search page.
export async function listRecentSearches(userId: string, take = 5) {
  return db.search.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true,
      keywords: true,
      sources: true,
      usedSample: true,
      createdAt: true,
      _count: { select: { posts: true } }, // posts this search found first
    },
  });
}

export type RecentSearch = Awaited<ReturnType<typeof listRecentSearches>>[number];

// The left column of the review page: leads waiting for a person (NEW, not hidden), newest
// first, same order as the leads table. Capped, because it's a work queue, not an archive.
export async function listReviewQueue(take = 50) {
  return db.post.findMany({
    where: { status: "NEW", NOT: hiddenWhere },
    orderBy: [{ postedAt: "desc" }, { id: "desc" }],
    take,
    select: {
      id: true,
      authorName: true,
      authorHandle: true,
      text: true,
      postedAt: true,
      analysis: { select: { eventType: true, sensitive: true, failed: true } },
    },
  });
}

export type QueueItem = Awaited<ReturnType<typeof listReviewQueue>>[number];

// A person is the same author handle on the same platform. These two queries stop two agents
// from writing to the same person about two of their posts.

type Author = { source: string; authorHandle: string };

const authorKey = (a: Author) => `${a.source}|${a.authorHandle}`;

// The most recent time this person was already contacted through ANOTHER lead, or null.
export async function getPriorContact(lead: Author & { id: string }) {
  return db.post.findFirst({
    where: {
      source: lead.source,
      authorHandle: lead.authorHandle,
      id: { not: lead.id },
      contactedAt: { not: null },
    },
    orderBy: { contactedAt: "desc" },
    select: {
      id: true,
      contactedAt: true,
      contactedBy: { select: { name: true, email: true } },
    },
  });
}

export type PriorContact = NonNullable<Awaited<ReturnType<typeof getPriorContact>>>;

// For the leads list: which of these authors were contacted through any lead.
// Returns keys made by authorKey(); one query for the whole page.
export async function contactedAuthorKeys(leads: Author[]): Promise<Set<string>> {
  if (leads.length === 0) return new Set();
  const rows = await db.post.findMany({
    where: {
      contactedAt: { not: null },
      OR: leads.map(({ source, authorHandle }) => ({ source, authorHandle })),
    },
    distinct: ["source", "authorHandle"],
    select: { source: true, authorHandle: true },
  });
  return new Set(rows.map(authorKey));
}

export { authorKey };
