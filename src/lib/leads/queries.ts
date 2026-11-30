import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { MIN_CONFIDENCE } from "@/lib/leads/constants";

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

export async function getSearchSummary(searchId: string) {
  const search = await db.search.findUnique({
    where: { id: searchId },
    include: {
      user: { select: { email: true } },
      _count: { select: { posts: true } }, // posts this search saved first = "new"
    },
  });
  if (!search) return null;

  const [hidden, failed] = await Promise.all([
    db.post.count({ where: { searchId, ...hiddenWhere } }),
    db.post.count({ where: { searchId, analysis: { is: { failed: true } } } }),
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
  };
}

export type SearchSummary = NonNullable<Awaited<ReturnType<typeof getSearchSummary>>>;

type ListLeadsOptions = {
  searchId?: string;
  showHidden?: boolean;
};

// Newest posts first. Phase 7 adds more filters (status, event type, source...).
export async function listLeads({ searchId, showHidden = false }: ListLeadsOptions) {
  const where: Prisma.PostWhereInput = {
    ...(searchId ? { searchId } : {}),
    ...(showHidden ? {} : { NOT: hiddenWhere }),
  };

  return db.post.findMany({
    where,
    orderBy: { postedAt: "desc" },
    take: 100,
    select: {
      id: true,
      source: true,
      url: true,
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
          reasoning: true,
          failed: true,
        },
      },
    },
  });
}

export async function countHiddenLeads(searchId?: string) {
  return db.post.count({ where: { ...(searchId ? { searchId } : {}), ...hiddenWhere } });
}

export type LeadListItem = Awaited<ReturnType<typeof listLeads>>[number];
