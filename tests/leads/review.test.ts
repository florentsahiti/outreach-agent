import { beforeEach, describe, expect, it, vi } from "vitest";

const { updateMany, findUnique } = vi.hoisted(() => ({
  updateMany: vi.fn(),
  findUnique: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ db: { post: { updateMany, findUnique } } }));

import { approveLead, undoStatusChange, UNDO_WINDOW_MS } from "@/lib/leads/review";

const now = new Date("2026-12-01T12:00:00Z");

beforeEach(() => {
  updateMany.mockReset();
  findUnique.mockReset();
});

describe("undoStatusChange", () => {
  it("returns an approved lead to NEW, only for its reviewer within the window", async () => {
    updateMany.mockResolvedValue({ count: 1 });

    const result = await undoStatusChange({ postId: "p1", userId: "u1", from: "APPROVED", now });

    expect(result).toEqual({ ok: true });
    const { where, data } = updateMany.mock.calls[0][0];
    expect(where).toEqual({
      id: "p1",
      status: "APPROVED",
      reviewedById: "u1",
      reviewedAt: { gte: new Date(now.getTime() - UNDO_WINDOW_MS) },
    });
    // The undo is recorded as a status change by this user, and the approved text is cleared.
    expect(data).toEqual({
      status: "NEW",
      finalMessage: null,
      reviewedById: "u1",
      reviewedAt: now,
    });
  });

  it("returns a contacted lead to APPROVED and keeps who approved it", async () => {
    updateMany.mockResolvedValue({ count: 1 });

    await undoStatusChange({ postId: "p1", userId: "u1", from: "CONTACTED", now });

    const { where, data } = updateMany.mock.calls[0][0];
    expect(where).toMatchObject({ status: "CONTACTED", contactedById: "u1" });
    expect(data).toEqual({ status: "APPROVED", contactedById: null, contactedAt: null });
  });

  it("refuses when nothing matched (too late, another user, or changed meanwhile)", async () => {
    updateMany.mockResolvedValue({ count: 0 });

    const result = await undoStatusChange({ postId: "p1", userId: "u2", from: "REJECTED", now });

    expect(result.ok).toBe(false);
  });

  it("has nothing to undo for a NEW lead", async () => {
    const result = await undoStatusChange({ postId: "p1", userId: "u1", from: "NEW", now });

    expect(result.ok).toBe(false);
    expect(updateMany).not.toHaveBeenCalled();
  });
});

describe("approveLead", () => {
  it("won't approve a sensitive post without the confirmation", async () => {
    findUnique.mockResolvedValue({ status: "NEW", analysis: { sensitive: true } });

    const result = await approveLead({
      postId: "p1",
      userId: "u1",
      message: "So sorry for your loss.",
      confirmedSensitive: false,
    });

    expect(result.ok).toBe(false);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it("only updates a lead that is still NEW", async () => {
    findUnique.mockResolvedValue({ status: "NEW", analysis: { sensitive: false } });
    updateMany.mockResolvedValue({ count: 0 }); // someone else got there first

    const result = await approveLead({
      postId: "p1",
      userId: "u1",
      message: "Congrats!",
      confirmedSensitive: false,
    });

    expect(updateMany.mock.calls[0][0].where).toEqual({ id: "p1", status: "NEW" });
    expect(result).toEqual({
      ok: false,
      error: "This lead was changed by someone else. Reload the page.",
    });
  });
});
