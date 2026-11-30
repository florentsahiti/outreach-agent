import { classifyPosts } from "@/lib/ai/classify";
import { draftPosts } from "@/lib/ai/draft";
import { db } from "@/lib/db";
import { MAX_POST_AGE_DAYS } from "@/lib/leads/constants";
import { relevantWhere } from "@/lib/leads/queries";
import { fetchFromSources } from "@/lib/sources";
import type { RawPost } from "@/lib/sources/types";

// How many posts to ask each source for, per keyword.
const LIMIT_PER_KEYWORD = 25;

export type SearchInput = {
  userId: string;
  keywords: string[];
  sources: string[];
};

export type SearchResult = {
  searchId: string;
  found: number; // unique, recent posts returned by the sources
  new: number; // posts saved for the first time
  duplicates: number; // posts we already had from an earlier search
  usedSample: boolean;
  failedSources: string[];
  ai: { classified: number; lifeEvents: number; failed: number };
  drafts: { drafted: number; failed: number };
};

// Two sources (or two keywords) can return the same post. Keep the first copy.
// The key is source + externalId, the same pair as the unique constraint on Post.
export function dedupePosts(posts: RawPost[]): RawPost[] {
  const unique = new Map<string, RawPost>();
  for (const post of posts) {
    const key = `${post.source}:${post.externalId}`;
    if (!unique.has(key)) unique.set(key, post);
  }
  return [...unique.values()];
}

// Keep only posts from the last MAX_POST_AGE_DAYS days (see constants.ts for why).
export function dropOldPosts(posts: RawPost[], now = Date.now()): RawPost[] {
  const cutoff = now - MAX_POST_AGE_DAYS * 24 * 60 * 60 * 1000;
  return posts.filter((post) => post.postedAt.getTime() >= cutoff);
}

// The whole search pipeline: fetch -> dedupe -> save search + new posts -> AI classify ->
// AI draft the relevant ones -> counts.
export async function runSearch({ userId, keywords, sources }: SearchInput): Promise<SearchResult> {
  // 1. Fetch from the sources (network, can take a few seconds). Never throws for a source
  //    failure: it falls back to sample data instead.
  const fetched = await fetchFromSources(sources, keywords, { limit: LIMIT_PER_KEYWORD });
  const posts = dropOldPosts(dedupePosts(fetched.posts));
  const failedSources = fetched.errors.map((e) => e.source);

  // 2. Save in one transaction, so we never end up with a search row but no posts (or the opposite).
  const { searchId, newPosts } = await db.$transaction(async (tx) => {
    const search = await tx.search.create({
      data: {
        userId,
        keywords,
        sources,
        resultCount: posts.length,
        usedSample: fetched.usedSample,
        failedSources,
      },
    });

    // skipDuplicates: the database's unique (source, externalId) constraint silently skips posts
    // we already stored. So the rows returned here are exactly the NEW posts.
    const newPosts = await tx.post.createManyAndReturn({
      data: posts.map((post) => ({ ...post, searchId: search.id })),
      skipDuplicates: true,
      select: { id: true, text: true, postedAt: true },
    });

    return { searchId: search.id, newPosts };
  });

  // 3. Classify only the new posts (old ones were classified when first found). Outside the
  //    transaction on purpose: AI calls are slow, and a failed call is saved as "analysis failed".
  const ai = await classifyPosts(newPosts);

  // 4. Draft a reply only for the new posts that passed classification.
  const relevant = await db.post.findMany({
    where: { id: { in: newPosts.map((p) => p.id) }, ...relevantWhere },
    select: { id: true },
  });
  const drafts = await draftPosts(relevant.map((p) => p.id));

  return {
    searchId,
    found: posts.length,
    new: newPosts.length,
    duplicates: posts.length - newPosts.length,
    usedSample: fetched.usedSample,
    failedSources,
    ai,
    drafts,
  };
}
