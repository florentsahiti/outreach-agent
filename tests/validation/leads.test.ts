import { describe, expect, it } from "vitest";

import { parseLeadFilters, reviewMessageSchema } from "@/lib/validation/leads";

describe("parseLeadFilters (URL params are user input)", () => {
  it("reads valid filters", () => {
    expect(
      parseLeadFilters({
        status: "NEW",
        event: "NEW_BABY",
        source: "mastodon",
        q: " house ",
        hidden: "1",
      }),
    ).toEqual({
      searchId: undefined,
      status: "NEW",
      eventType: "NEW_BABY",
      source: "mastodon",
      q: "house",
      showHidden: true,
    });
  });

  it("ignores invalid or empty values instead of failing", () => {
    expect(
      parseLeadFilters({ status: "DELETED", event: "", q: "   ", source: ["a", "b"] }),
    ).toEqual({
      searchId: undefined,
      status: undefined,
      eventType: undefined,
      source: undefined,
      q: undefined,
      showHidden: false,
    });
  });
});

describe("reviewMessageSchema", () => {
  it("trims the approved message", () => {
    expect(reviewMessageSchema.parse("  Congrats!  ")).toBe("Congrats!");
  });

  it("rejects an empty or too long message", () => {
    expect(reviewMessageSchema.safeParse("   ").success).toBe(false);
    expect(reviewMessageSchema.safeParse("x".repeat(1001)).success).toBe(false);
  });
});
