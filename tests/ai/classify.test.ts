import { zodTextFormat } from "openai/helpers/zod";
import { beforeEach, describe, expect, it, vi } from "vitest";

// No real OpenAI calls and no database: both are replaced with fakes.
const { parse } = vi.hoisted(() => ({ parse: vi.fn() }));
vi.mock("@/lib/ai/client", () => ({
  openai: { responses: { parse } },
  getModel: () => "test-model",
}));
vi.mock("@/lib/db", () => ({ db: {} }));

import { classificationSchema, classifyText } from "@/lib/ai/classify";

const valid = {
  isLifeEvent: true,
  eventType: "NEW_BABY",
  confidence: 0.92,
  sensitive: false,
  reasoning: "The poster says their daughter was born this morning.",
};

describe("classificationSchema (Zod parsing of AI output)", () => {
  it("accepts a valid classification", () => {
    expect(classificationSchema.parse(valid)).toEqual(valid);
  });

  it.each([
    ["an unknown event type", { ...valid, eventType: "BIRTHDAY" }],
    ["confidence above 1", { ...valid, confidence: 1.5 }],
    ["confidence below 0", { ...valid, confidence: -0.1 }],
    ["a string instead of a boolean", { ...valid, sensitive: "no" }],
    [
      "a missing field",
      { isLifeEvent: true, eventType: "NEW_BABY", confidence: 0.9, sensitive: false },
    ],
    ["reasoning that is too long", { ...valid, reasoning: "x".repeat(401) }],
  ])("rejects %s", (_, output) => {
    expect(classificationSchema.safeParse(output).success).toBe(false);
  });
});

describe("raw model output -> parsed classification (the SDK's parse step)", () => {
  const format = zodTextFormat(classificationSchema, "classification");

  it("parses valid JSON text", () => {
    expect(format.$parseRaw(JSON.stringify(valid))).toEqual(valid);
  });

  it("throws on text that isn't JSON", () => {
    expect(() => format.$parseRaw("Sure! This post is about a baby.")).toThrow();
  });

  it("throws on JSON that doesn't match the schema", () => {
    expect(() => format.$parseRaw(JSON.stringify({ ...valid, confidence: "high" }))).toThrow();
  });
});

describe("classifyText", () => {
  const postedAt = new Date("2026-11-29T10:00:00Z");
  beforeEach(() => {
    parse.mockReset();
  });

  it("returns the classification when the model answers", async () => {
    parse.mockResolvedValue({ output_parsed: valid, status: "completed" });
    await expect(classifyText("Our daughter arrived!", postedAt)).resolves.toEqual({
      ok: true,
      model: "test-model",
      classification: valid,
    });
  });

  it("sends the post date and wraps the post in <post> tags", async () => {
    parse.mockResolvedValue({ output_parsed: valid });
    await classifyText("Hello", postedAt);
    const request = parse.mock.calls[0][0];
    expect(request.model).toBe("test-model");
    expect(request.input).toContain("posted on 2026-11-29");
    expect(request.input).toContain("<post>\nHello\n</post>");
  });

  it("fixes contradictions: isLifeEvent follows eventType, and a parent's death is always sensitive", async () => {
    parse.mockResolvedValue({
      output_parsed: {
        ...valid,
        isLifeEvent: false,
        eventType: "LOSS_OF_PARENT",
        sensitive: false,
      },
    });
    const result = await classifyText("My dad passed away last night.", postedAt);
    expect(result.ok && result.classification).toMatchObject({
      isLifeEvent: true,
      sensitive: true,
    });
  });

  it("reports a failure (not a crash) when there is no parsed output", async () => {
    parse.mockResolvedValue({
      output_parsed: null,
      status: "incomplete",
      incomplete_details: { reason: "max_output_tokens" },
    });
    await expect(classifyText("Hello", postedAt)).resolves.toEqual({
      ok: false,
      model: "test-model",
      error: "No valid JSON (max_output_tokens)",
    });
  });

  it("reports a failure (not a crash) when the API call throws", async () => {
    parse.mockRejectedValue(new Error("429 Rate limit reached"));
    await expect(classifyText("Hello", postedAt)).resolves.toMatchObject({
      ok: false,
      error: "429 Rate limit reached",
    });
  });
});
