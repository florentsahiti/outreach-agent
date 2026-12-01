// Pure helpers for the search pipeline: no database, no network, so they are easy to test.
import { MAX_POST_AGE_DAYS } from "@/lib/leads/constants";
import type { RawPost } from "@/lib/sources/types";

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
