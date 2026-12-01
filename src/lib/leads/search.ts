import { classifyPosts } from "@/lib/ai/classify";
import { draftPosts } from "@/lib/ai/draft";
import { db } from "@/lib/db";
import { dedupePosts, dropOldPosts } from "@/lib/leads/post-filters";
import { relevantWhere } from "@/lib/leads/queries";
import { fetchFromSources } from "@/lib/sources";

// How many posts to ask each source for, per keyword.
const LIMIT_PER_KEYWORD = 25;

export type SearchInput = {
  userId: string;
  keywords: string[];
  sources: string[];
};

export type StartedSearch = {
  searchId: string;
  found: number; // unique, recent posts returned by the sources
  new: number; // posts saved for the first time
};

// A search runs in two parts, so the person isn't stuck waiting ~45 s:
//   1. startSearch   - fetch -> dedupe -> save the search + new posts (a few seconds).
//                      The page then redirects to the results right away.
//   2. analyzeSearch - AI classify -> AI draft the relevant ones -> mark the search analyzed.
//                      Runs in the background (after() in the search action); the results page
//                      shows the progress and refreshes until it's done.

export async function startSearch({
  userId,
  keywords,
  sources,
}: SearchInput): Promise<StartedSearch> {
  // Fetch from the sources (network, can take a few seconds). Never throws for a source
  // failure: it falls back to sample data instead.
  const fetched = await fetchFromSources(sources, keywords, { limit: LIMIT_PER_KEYWORD });
  const posts = dropOldPosts(dedupePosts(fetched.posts));

  // Save in one transaction, so we never end up with a search row but no posts (or the opposite).
  return db.$transaction(async (tx) => {
    const search = await tx.search.create({
      data: {
        userId,
        keywords,
        sources,
        resultCount: posts.length,
        usedSample: fetched.usedSample,
        failedSources: fetched.errors.map((e) => e.source),
        // Nothing new means nothing to analyze: finished right away.
        analyzedAt: posts.length === 0 ? new Date() : null,
      },
    });

    // skipDuplicates: the database's unique (source, externalId) constraint silently skips posts
    // we already stored. So the rows returned here are exactly the NEW posts.
    const newPosts = await tx.post.createManyAndReturn({
      data: posts.map((post) => ({ ...post, searchId: search.id })),
      skipDuplicates: true,
      select: { id: true },
    });

    if (newPosts.length === 0 && posts.length > 0) {
      await tx.search.update({ where: { id: search.id }, data: { analyzedAt: new Date() } });
    }

    return { searchId: search.id, found: posts.length, new: newPosts.length };
  });
}

// The AI part of a search. Safe to run again (the "Retry" button does): it only classifies
// posts that have no analysis yet, and only drafts relevant posts that have no draft yet.
// A single post that fails is saved as "analysis failed" / no draft; it never stops the rest.
export async function analyzeSearch(searchId: string): Promise<void> {
  // The search's own posts (the ones it found first), not analyzed yet.
  const toClassify = await db.post.findMany({
    where: { searchId, analysis: { is: null } },
    select: { id: true, text: true, postedAt: true },
  });
  await classifyPosts(toClassify);

  const toDraft = await db.post.findMany({
    where: { searchId, ...relevantWhere, drafts: { none: {} } },
    select: { id: true },
  });
  await draftPosts(toDraft.map((p) => p.id));

  await db.search.update({ where: { id: searchId }, data: { analyzedAt: new Date() } });
}
