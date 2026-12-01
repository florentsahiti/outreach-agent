import type { RawPost } from "@/lib/sources/types";

// A RawPost with sensible defaults; override only what a test cares about.
export function rawPost(overrides: Partial<RawPost> = {}): RawPost {
  return {
    source: "bluesky",
    externalId: "id-1",
    url: "https://example.com/post/1",
    authorHandle: "alice.example",
    authorName: "Alice",
    text: "We just bought our first house!",
    postedAt: new Date("2026-11-30T12:00:00Z"),
    ...overrides,
  };
}

export const DAY_MS = 24 * 60 * 60 * 1000;
