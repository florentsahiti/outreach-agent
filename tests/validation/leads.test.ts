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
        page: "3",
      }),
    ).toEqual({
      searchId: undefined,
      status: "NEW",
      eventType: "NEW_BABY",
      source: "mastodon",
      q: "house",
      showHidden: true,
      page: 3,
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
      page: 1,
    });
  });

  it("shows New by default, every status with ?status=all, and all of a search's results", () => {
    expect(parseLeadFilters({}).status).toBe("NEW");
    expect(parseLeadFilters({ status: "all" }).status).toBeUndefined();
    expect(parseLeadFilters({ search: "s1" }).status).toBeUndefined();
    expect(parseLeadFilters({ search: "s1", status: "WON" }).status).toBe("WON");
  });

  it("falls back to page 1 for a bad page number", () => {
    for (const page of ["0", "-2", "1.5", "abc", "99999999"]) {
      expect(parseLeadFilters({ page }).page).toBe(1);
    }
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
