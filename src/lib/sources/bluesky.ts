import { AtpAgent, XRPCError, type AppBskyFeedDefs } from "@atproto/api";
import { z } from "zod";

import type { RawPost, SourceAdapter } from "./types";

// Bluesky's official API (AT Protocol). Post search needs a logged-in account, so we log in
// with an app password: a separate, revocable password that can't change account settings.
const SERVICE = "https://bsky.social";
const MAX_PER_REQUEST = 100; // API limit for searchPosts

// Reuse one logged-in agent across searches instead of logging in every time.
// (Bluesky rate-limits logins much more strictly than searches.) The agent refreshes its own tokens.
let agentPromise: Promise<AtpAgent> | null = null;

function getAgent(): Promise<AtpAgent> {
  agentPromise ??= login().catch((error: unknown) => {
    agentPromise = null; // don't cache a failed login; try again next time
    throw error;
  });
  return agentPromise;
}

async function login(): Promise<AtpAgent> {
  const identifier = process.env.BLUESKY_HANDLE;
  const password = process.env.BLUESKY_APP_PASSWORD;
  if (!identifier || !password) {
    throw new Error("BLUESKY_HANDLE and BLUESKY_APP_PASSWORD must be set");
  }
  const agent = new AtpAgent({ service: SERVICE });
  await agent.login({ identifier, password });
  return agent;
}

// The post "record" is untyped JSON from the network, so check the two fields we need.
const postRecordSchema = z.object({
  text: z.string(),
  createdAt: z.string(),
});

// Turn Bluesky's PostView into our RawPost. Returns null for posts we can't use.
export function mapPostView(post: AppBskyFeedDefs.PostView): RawPost | null {
  const record = postRecordSchema.safeParse(post.record);
  if (!record.success || record.data.text.trim() === "") {
    return null;
  }

  // uri looks like at://did:plc:abc123/app.bsky.feed.post/3kxyz... The last part is the post key (rkey).
  const rkey = post.uri.split("/").pop();
  const handle = post.author.handle;
  const postedAt = new Date(record.data.createdAt);

  return {
    source: "bluesky",
    externalId: post.uri,
    url: `https://bsky.app/profile/${handle}/post/${rkey}`,
    authorHandle: handle,
    authorName: post.author.displayName?.trim() || null,
    text: record.data.text,
    // Some clients send odd dates; fall back to when Bluesky indexed the post.
    postedAt: Number.isNaN(postedAt.getTime()) ? new Date(post.indexedAt) : postedAt,
  };
}

export const blueskyAdapter: SourceAdapter = {
  name: "bluesky",

  async search(keywords, { limit }) {
    const agent = await getAgent(); // a failed login throws: the registry then knows Bluesky is down
    const posts = new Map<string, RawPost>(); // keyed by externalId, so a post found by two keywords counts once
    let failures = 0;

    for (const keyword of keywords) {
      try {
        const { data } = await agent.app.bsky.feed.searchPosts({
          q: keyword,
          sort: "latest",
          lang: "en",
          limit: Math.min(limit, MAX_PER_REQUEST),
        });
        for (const view of data.posts) {
          const post = mapPostView(view);
          if (post) posts.set(post.externalId, post);
        }
      } catch (error) {
        failures++;
        if (error instanceof XRPCError && error.status === 429) {
          // Rate limited: stop here and keep what we already have.
          console.warn(`[bluesky] rate limited after ${posts.size} posts, stopping early`);
          break;
        }
        console.warn(`[bluesky] search failed for "${keyword}":`, errorMessage(error));
      }
    }

    // Every single keyword failed: report it as a failure so the registry can fall back.
    if (failures > 0 && posts.size === 0) {
      throw new Error("Bluesky search failed for every keyword");
    }
    return [...posts.values()];
  },
};

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
