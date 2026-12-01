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
    ],
    contacted: [{ userId: "u2", count: 1, last: d("2026-11-28") }],
  });

  it("adds up each person's activity", () => {
    expect(members[0].stats).toEqual({
      searches: 3,
      leadsFound: 14, // summed across their searches
      approved: 3, // approved + approved-then-contacted
      rejected: 5,
      contacted: 0,
      lastActiveAt: d("2026-11-25"), // the latest of any action
    });
  });

  it("credits approving and contacting to whoever did each", () => {
    expect(members[1].stats).toMatchObject({ approved: 1, contacted: 1 });
    expect(members[1].stats.lastActiveAt).toEqual(d("2026-11-28"));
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
    });
    expect(only.stats.searches).toBe(0);
  });

  it("sums the team totals", () => {
    expect(sumStats(members)).toEqual({
      searches: 3,
      leadsFound: 14,
      approved: 4,
      rejected: 5,
      contacted: 1,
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
