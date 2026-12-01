import { describe, expect, it } from "vitest";

import { formatAge, formatAgo, initialsOf, pluralize } from "@/lib/format";

describe("initialsOf", () => {
  it("takes the first letter of the first and last word", () => {
    expect(initialsOf("Megan Kowalski")).toBe("MK");
    expect(initialsOf("Mary Jo van der Berg")).toBe("MB");
  });

  it("uses one letter for a single word or a handle", () => {
    expect(initialsOf("rachel")).toBe("R");
    expect(initialsOf("@megkowalski.bsky.social")).toBe("M");
  });

  it("skips words without letters, like emoji", () => {
    expect(initialsOf("🌱 Ana")).toBe("A");
    expect(initialsOf("🌱")).toBe("?");
    expect(initialsOf("")).toBe("?");
  });

  it("handles non-Latin letters", () => {
    expect(initialsOf("élodie ørsted")).toBe("ÉØ");
  });
});

describe("formatAge", () => {
  const now = new Date("2026-12-01T12:00:00Z");
  const ago = (ms: number) => new Date(now.getTime() - ms);

  it("rounds down to minutes, hours and days", () => {
    expect(formatAge(ago(30_000), now)).toBe("now");
    expect(formatAge(ago(12 * 60_000), now)).toBe("12m");
    expect(formatAge(ago(3 * 3_600_000 + 59 * 60_000), now)).toBe("3h");
    expect(formatAge(ago(5 * 86_400_000), now)).toBe("5d");
  });

  it("shows a date after 30 days, and never a negative age", () => {
    expect(formatAge(new Date("2026-10-14T09:00:00Z"), now)).toBe("14 Oct");
    expect(formatAge(new Date("2026-12-02T00:00:00Z"), now)).toBe("now");
  });

  it("adds 'ago' only to relative ages", () => {
    expect(formatAgo(ago(12 * 60_000), now)).toBe("12m ago");
    expect(formatAgo(ago(1_000), now)).toBe("just now");
    expect(formatAgo(new Date("2026-10-14T09:00:00Z"), now)).toBe("14 Oct");
  });
});

describe("pluralize", () => {
  it("picks the singular only for exactly one", () => {
    expect(pluralize(1, "lead")).toBe("1 lead");
    expect(pluralize(0, "lead")).toBe("0 leads");
    expect(pluralize(2, "search", "searches")).toBe("2 searches");
  });
});
