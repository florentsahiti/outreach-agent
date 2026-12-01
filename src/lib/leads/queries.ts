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

  const [hidden, failed, drafted] = await Promise.all([
    db.post.count({ where: { searchId, ...hiddenWhere } }),
    db.post.count({ where: { searchId, analysis: { is: { failed: true } } } }),
    db.post.count({ where: { searchId, drafts: { some: {} } } }),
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
    relevant: newCount - hidden - failed,
    hidden,
    analysisFailed: failed,
    drafted,
  };
}

export type SearchSummary = NonNullable<Awaited<ReturnType<typeof getSearchSummary>>>;

// Newest posts first, narrowed by the filters from the URL (see validation/leads.ts).
export async function listLeads(filters: LeadFilters) {
  const where: Prisma.PostWhereInput = {
    AND: [filterWhere(filters), filters.showHidden ? {} : { NOT: hiddenWhere }],
  };

  return db.post.findMany({
    where,
    orderBy: { postedAt: "desc" },
    take: 100,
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
    },
  });
}

export type LeadDetail = NonNullable<Awaited<ReturnType<typeof getLead>>>;

export type LeadListItem = Awaited<ReturnType<typeof listLeads>>[number];

// Team-wide numbers for the dashboard header on /leads. Status counts leave out hidden posts
// (the AI said "not relevant"), so NEW means "waiting for a person". Event counts are the
// relevant leads only.
export async function getDashboardCounts() {
  const [byStatus, byEvent] = await Promise.all([
    db.post.groupBy({ by: ["status"], where: { NOT: hiddenWhere }, _count: true }),
    db.analysis.groupBy({
      by: ["eventType"],
      where: { failed: false, isLifeEvent: true, confidence: { gte: MIN_CONFIDENCE } },
      _count: true,
    }),
  ]);
  return {
    status: Object.fromEntries(byStatus.map((row) => [row.status, row._count])),
    event: Object.fromEntries(byEvent.map((row) => [row.eventType, row._count])),
  };
}

export type DashboardCounts = Awaited<ReturnType<typeof getDashboardCounts>>;
