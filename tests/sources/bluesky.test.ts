import type { AppBskyFeedDefs } from "@atproto/api";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Replace the real Bluesky SDK with a fake: no network, no login. vi.hoisted lets the mock
// factory (which Vitest moves to the top of the file) use these functions.
const { login, searchPosts } = vi.hoisted(() => ({ login: vi.fn(), searchPosts: vi.fn() }));

vi.mock("@atproto/api", () => {
  class XRPCError extends Error {
    constructor(public status: number) {
      super(`XRPC ${status}`);
    }
  }
  class AtpAgent {
    login = login;
    app = { bsky: { feed: { searchPosts } } };
  }
  return { AtpAgent, XRPCError };
});

// A Bluesky PostView as the API returns it (only the parts we read).
function postView(overrides: Partial<AppBskyFeedDefs.PostView> = {}): AppBskyFeedDefs.PostView {
  return {
    uri: "at://did:plc:abc123/app.bsky.feed.post/3kxyz",
    cid: "cid",
    author: { did: "did:plc:abc123", handle: "alice.bsky.social", displayName: "Alice" },
    record: {
      $type: "app.bsky.feed.post",
      text: "We just had our first baby!",
      createdAt: "2026-11-29T10:00:00.000Z",
    },
    indexedAt: "2026-11-29T10:00:05.000Z",
    ...overrides,
  } as AppBskyFeedDefs.PostView;
}

// Fresh module per test: the adapter caches its logged-in agent at module level.
async function loadAdapter() {
  vi.resetModules();
  return import("@/lib/sources/bluesky");
}

beforeEach(() => {
  vi.stubEnv("BLUESKY_HANDLE", "test.bsky.social");
  vi.stubEnv("BLUESKY_APP_PASSWORD", "test-app-password");
  login.mockReset().mockResolvedValue({});
  searchPosts.mockReset();
});

describe("mapPostView", () => {
  it("maps a post to a RawPost with a public bsky.app link", async () => {
    const { mapPostView } = await loadAdapter();
    expect(mapPostView(postView())).toEqual({
      source: "bluesky",
      externalId: "at://did:plc:abc123/app.bsky.feed.post/3kxyz",
      url: "https://bsky.app/profile/alice.bsky.social/post/3kxyz",
      authorHandle: "alice.bsky.social",
      authorName: "Alice",
      text: "We just had our first baby!",
      postedAt: new Date("2026-11-29T10:00:00.000Z"),
    });
  });

  it("uses indexedAt when the post's own date is invalid", async () => {
    const { mapPostView } = await loadAdapter();
    const post = mapPostView(postView({ record: { text: "hi", createdAt: "garbage" } }));
    expect(post?.postedAt).toEqual(new Date("2026-11-29T10:00:05.000Z"));
  });

  it("treats a blank display name as no name", async () => {
    const { mapPostView } = await loadAdapter();
    const post = mapPostView(
      postView({ author: { did: "d", handle: "bob.example", displayName: "  " } }),
    );
    expect(post?.authorName).toBeNull();
  });

  it.each([
    ["empty text", { text: "   ", createdAt: "2026-11-29T10:00:00Z" }],
    ["a record without text", { createdAt: "2026-11-29T10:00:00Z" }],
    ["a record that isn't an object", "nonsense"],
  ])("skips %s", async (_, record) => {
    const { mapPostView } = await loadAdapter();
    expect(mapPostView(postView({ record: record as never }))).toBeNull();
  });
});

describe("blueskyAdapter.search (mocked SDK)", () => {
  it("logs in once and searches each keyword, deduping posts", async () => {
    searchPosts.mockResolvedValue({ data: { posts: [postView()] } });
    const { blueskyAdapter } = await loadAdapter();

    const posts = await blueskyAdapter.search(["new baby", "first baby"], { limit: 25 });

    expect(login).toHaveBeenCalledOnce();
    expect(searchPosts).toHaveBeenCalledTimes(2);
    expect(searchPosts).toHaveBeenCalledWith({
      q: "new baby",
      sort: "latest",
      lang: "en",
      limit: 25,
    });
    expect(posts).toHaveLength(1); // same post from both keywords
  });

  it("keeps the other keywords' posts when one keyword fails", async () => {
    searchPosts
      .mockRejectedValueOnce(new Error("timeout"))
      .mockResolvedValueOnce({ data: { posts: [postView()] } });
    const { blueskyAdapter } = await loadAdapter();
    await expect(blueskyAdapter.search(["a", "b"], { limit: 25 })).resolves.toHaveLength(1);
  });

  it("throws when every keyword failed", async () => {
    searchPosts.mockRejectedValue(new Error("timeout"));
    const { blueskyAdapter } = await loadAdapter();
    await expect(blueskyAdapter.search(["a", "b"], { limit: 25 })).rejects.toThrow(
      "Bluesky search failed for every keyword",
    );
  });

  it("throws when login fails, so the registry knows Bluesky is down", async () => {
    login.mockRejectedValue(new Error("Invalid identifier or password"));
    const { blueskyAdapter } = await loadAdapter();
    await expect(blueskyAdapter.search(["a"], { limit: 25 })).rejects.toThrow("Invalid identifier");
    expect(searchPosts).not.toHaveBeenCalled();
  });

  it("throws a clear error when the credentials are missing", async () => {
    vi.stubEnv("BLUESKY_APP_PASSWORD", "");
    const { blueskyAdapter } = await loadAdapter();
    await expect(blueskyAdapter.search(["a"], { limit: 25 })).rejects.toThrow(
      "BLUESKY_HANDLE and BLUESKY_APP_PASSWORD must be set",
    );
  });
});
