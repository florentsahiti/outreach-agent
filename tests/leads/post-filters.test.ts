import { describe, expect, it } from "vitest";

import { MAX_POST_AGE_DAYS } from "@/lib/leads/constants";
import { dedupePosts, dropOldPosts } from "@/lib/leads/post-filters";

import { DAY_MS, rawPost } from "../helpers";

describe("dedupePosts", () => {
  it("removes the same post found twice (two keywords, same source)", () => {
    const posts = [
      rawPost({ externalId: "a" }),
      rawPost({ externalId: "b" }),
      rawPost({ externalId: "a" }),
    ];
    expect(dedupePosts(posts).map((p) => p.externalId)).toEqual(["a", "b"]);
  });

  it("keeps the first copy", () => {
    const first = rawPost({ externalId: "a", text: "first" });
    const second = rawPost({ externalId: "a", text: "second" });
    expect(dedupePosts([first, second])).toEqual([first]);
  });

  it("treats the same id on different sources as different posts", () => {
    const posts = [
      rawPost({ source: "bluesky", externalId: "1" }),
      rawPost({ source: "mastodon", externalId: "1" }),
    ];
    expect(dedupePosts(posts)).toHaveLength(2);
  });

  it("handles an empty list", () => {
    expect(dedupePosts([])).toEqual([]);
  });
});

describe("dropOldPosts", () => {
  const now = new Date("2026-11-30T12:00:00Z").getTime();
  const aged = (days: number) =>
    rawPost({ externalId: `${days}d`, postedAt: new Date(now - days * DAY_MS) });

  it(`keeps posts up to ${MAX_POST_AGE_DAYS} days old and drops older ones`, () => {
    const posts = [aged(0), aged(MAX_POST_AGE_DAYS - 1), aged(MAX_POST_AGE_DAYS + 1), aged(400)];
    expect(dropOldPosts(posts, now).map((p) => p.externalId)).toEqual([
      "0d",
      `${MAX_POST_AGE_DAYS - 1}d`,
    ]);
  });

  it("keeps a post exactly at the limit", () => {
    expect(dropOldPosts([aged(MAX_POST_AGE_DAYS)], now)).toHaveLength(1);
  });
});
