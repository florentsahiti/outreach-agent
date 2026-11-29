import { db } from "@/lib/db";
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
  found: number; // unique posts returned by the sources
  new: number; // posts saved for the first time
  duplicates: number; // posts we already had from an earlier search
  usedSample: boolean;
  failedSources: string[];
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

// The whole search pipeline: fetch -> dedupe -> save search + new posts -> counts.
export async function runSearch({ userId, keywords, sources }: SearchInput): Promise<SearchResult> {
  // 1. Fetch from the sources (network, can take a few seconds). Never throws for a source
  //    failure: it falls back to sample data instead.
  const fetched = await fetchFromSources(sources, keywords, { limit: LIMIT_PER_KEYWORD });
  const posts = dedupePosts(fetched.posts);
  const failedSources = fetched.errors.map((e) => e.source);

  // 2. Save in one transaction, so we never end up with a search row but no posts (or the opposite).
  const { searchId, created } = await db.$transaction(async (tx) => {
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
    // we already stored. The returned count is therefore exactly the number of NEW posts.
    const { count } = await tx.post.createMany({
      data: posts.map((post) => ({ ...post, searchId: search.id })),
      skipDuplicates: true,
    });

    return { searchId: search.id, created: count };
  });

  return {
    searchId,
    found: posts.length,
    new: created,
    duplicates: posts.length - created,
    usedSample: fetched.usedSample,
    failedSources,
  };
}
