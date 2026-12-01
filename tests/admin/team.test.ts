import { describe, expect, it } from "vitest";

import { buildTeamStats, sumStats } from "@/lib/admin/team";
import { createMemberSchema, parsePeriod, periodStart } from "@/lib/validation/admin";

const ana = {
  id: "u1",
  name: "Ana",
  email: "ana@agency.com",
  role: "admin",
  banned: false,
  createdAt: new Date("2026-11-01"),
};
const ben = { ...ana, id: "u2", name: "Ben", email: "ben@agency.com", role: "user", banned: true };
const d = (iso: string) => new Date(iso);

describe("buildTeamStats", () => {
  const members = buildTeamStats([ana, ben], {
    searches: [{ userId: "u1", count: 3, last: d("2026-11-20") }],
    found: [
      { userId: "u1", count: 10 },
      { userId: "u1", count: 4 },
    ],
    reviews: [
      { userId: "u1", status: "APPROVED", count: 2, last: d("2026-11-25") },
      { userId: "u1", status: "CONTACTED", count: 1, last: d("2026-11-22") },
      { userId: "u1", status: "REJECTED", count: 5, last: d("2026-11-21") },
      { userId: "u2", status: "APPROVED", count: 1, last: d("2026-11-10") },
      { userId: "u2", status: "WON", count: 2, last: d("2026-11-11") },
    ],
    contacted: [{ userId: "u2", count: 1, last: d("2026-11-28") }],
    replied: [{ userId: "u2", count: 3, last: d("2026-11-29") }],
    closed: [
      { userId: "u2", status: "WON", count: 2, last: d("2026-11-30") },
      { userId: "u2", status: "LOST", count: 1, last: d("2026-11-26") },
    ],
  });

  it("adds up each person's activity", () => {
    expect(members[0].stats).toEqual({
      searches: 3,
      leadsFound: 14, // summed across their searches
      approved: 3, // approved + approved-then-contacted
      rejected: 5,
      contacted: 0,
      replied: 0,
      won: 0,
      lastActiveAt: d("2026-11-25"), // the latest of any action
    });
  });

  it("credits approving, contacting, replies and wins to whoever did each", () => {
    // A lead now WON was still approved by its reviewer; only WON outcomes count as won.
    expect(members[1].stats).toMatchObject({ approved: 3, contacted: 1, replied: 3, won: 2 });
    expect(members[1].stats.lastActiveAt).toEqual(d("2026-11-30"));
  });

  it("maps role and deactivated state", () => {
    expect(members.map((m) => [m.role, m.active])).toEqual([
      ["admin", true],
      ["user", false],
    ]);
  });

  it("ignores rows for users it wasn't given", () => {
    const [only] = buildTeamStats([ana], {
      searches: [{ userId: "ghost", count: 9, last: null }],
      found: [],
      reviews: [],
      contacted: [],
      replied: [],
      closed: [],
    });
    expect(only.stats.searches).toBe(0);
  });

  it("sums the team totals", () => {
    expect(sumStats(members)).toEqual({
      searches: 3,
      leadsFound: 14,
      approved: 6,
      rejected: 5,
      contacted: 1,
      replied: 3,
      won: 2,
    });
  });
});

describe("admin validation", () => {
  it("accepts a new member and lowercases the email", () => {
    const parsed = createMemberSchema.parse({
      name: " Ana ",
      email: "Ana@Agency.com",
      password: "long-enough",
      role: "user",
    });
    expect(parsed).toMatchObject({ name: "Ana", email: "ana@agency.com" });
  });

  it("rejects a short password or an unknown role", () => {
    const base = { name: "Ana", email: "ana@agency.com" };
    expect(createMemberSchema.safeParse({ ...base, password: "short", role: "user" }).success).toBe(
      false,
    );
    expect(
      createMemberSchema.safeParse({ ...base, password: "long-enough", role: "owner" }).success,
    ).toBe(false);
  });

  it("reads the period from the URL, defaulting to 30 days", () => {
    expect(parsePeriod("7d")).toBe("7d");
    expect(parsePeriod("all")).toBe("all");
    expect(parsePeriod("forever")).toBe("30d");
    expect(parsePeriod(undefined)).toBe("30d");
    expect(periodStart("all")).toBeNull();
    expect(periodStart("7d", d("2026-12-08T00:00:00Z"))).toEqual(d("2026-12-01T00:00:00Z"));
  });
});
