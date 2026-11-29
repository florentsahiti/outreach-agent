import { db } from "@/lib/db";

// Read-only queries for the leads pages. Leads are shared by the whole team, so there is no
// per-user filter here; callers must already have checked the session (getCurrentUser).

export async function getSearchSummary(searchId: string) {
  const search = await db.search.findUnique({
    where: { id: searchId },
    include: {
      user: { select: { email: true } },
      _count: { select: { posts: true } }, // posts this search saved first = "new"
    },
  });
  if (!search) return null;

  return {
    id: search.id,
    keywords: search.keywords,
    sources: search.sources,
    createdAt: search.createdAt,
    ranBy: search.user.email,
    usedSample: search.usedSample,
    failedSources: search.failedSources,
    found: search.resultCount,
    new: search._count.posts,
    duplicates: search.resultCount - search._count.posts,
  };
}

export type SearchSummary = NonNullable<Awaited<ReturnType<typeof getSearchSummary>>>;

// Newest posts first. Phase 7 adds filters (status, event type...) and the AI analysis.
export async function listLeads({ searchId }: { searchId?: string }) {
  return db.post.findMany({
    where: searchId ? { searchId } : undefined,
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
    },
  });
}

export type LeadListItem = Awaited<ReturnType<typeof listLeads>>[number];
