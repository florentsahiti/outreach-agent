import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";

import { EventType } from "@/generated/prisma/enums";
import { getModel, openai } from "@/lib/ai/client";
import { buildClassifyMessage, CLASSIFY_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import { mapWithConcurrency } from "@/lib/concurrency";
import { db } from "@/lib/db";

// What the model must return. The SDK turns this into a JSON schema for the API (structured
// output), and checks the reply against it again with Zod before we ever see it.
export const classificationSchema = z.object({
  isLifeEvent: z.boolean(),
  eventType: z.enum(EventType),
  confidence: z.number().min(0).max(1),
  sensitive: z.boolean(),
  reasoning: z.string().max(400),
});

export type Classification = z.infer<typeof classificationSchema>;

// How many AI calls run at the same time. Each takes a few seconds, so this mostly sets how
// long a search waits. Kept modest to stay well inside the API rate limits.
const CONCURRENCY = 10;

type PostToClassify = { id: string; text: string; postedAt: Date };

type ClassifyResult =
  | { ok: true; model: string; classification: Classification }
  | { ok: false; model: string; error: string };

// One AI call for one post. Never throws: every failure comes back as { ok: false }.
export async function classifyText(text: string, postedAt: Date): Promise<ClassifyResult> {
  const model = getModel("CLASSIFY_MODEL");
  try {
    const response = await openai.responses.parse({
      model,
      instructions: CLASSIFY_SYSTEM_PROMPT,
      input: buildClassifyMessage(text, postedAt),
      // Structured output: the model must answer with JSON matching the schema.
      text: { format: zodTextFormat(classificationSchema, "classification") },
      reasoning: { effort: "low" }, // a quick judgment call doesn't need deep reasoning
      max_output_tokens: 2000, // room for (short) reasoning plus the JSON
    });

    if (!response.output_parsed) {
      // No parsed JSON: the model refused, or the answer was cut off.
      const reason = response.incomplete_details?.reason ?? response.status;
      return { ok: false, model, error: `No valid JSON (${reason})` };
    }
    return { ok: true, model, classification: normalize(response.output_parsed) };
  } catch (error) {
    // Network errors, API errors, and JSON/Zod validation errors all end up here.
    return { ok: false, model, error: error instanceof Error ? error.message : String(error) };
  }
}

// Keep the fields consistent even if the model contradicts itself.
function normalize(c: Classification): Classification {
  const isLifeEvent = c.eventType !== "NONE";
  return {
    ...c,
    isLifeEvent,
    // Grief is always sensitive, whatever the model said.
    sensitive: c.sensitive || c.eventType === "LOSS_OF_PARENT",
  };
}

// Classify one stored post and save the Analysis (one per post: upsert replaces an older one).
export async function classifyPost(post: PostToClassify) {
  const postId = post.id;
  const result = await classifyText(post.text, post.postedAt);

  if (!result.ok) {
    console.warn(`[classify] post ${postId} failed: ${result.error}`);
    const failed = { failed: true, model: result.model, reasoning: null };
    // Reset the other fields to their defaults so an old result doesn't linger.
    const defaults = {
      isLifeEvent: false,
      eventType: EventType.NONE,
      confidence: 0,
      sensitive: false,
    };
    await db.analysis.upsert({
      where: { postId },
      create: { postId, ...defaults, ...failed },
      update: { ...defaults, ...failed },
    });
    return { ok: false as const };
  }

  const data = { ...result.classification, model: result.model, failed: false };
  await db.analysis.upsert({ where: { postId }, create: { postId, ...data }, update: data });
  return { ok: true as const, isLifeEvent: data.isLifeEvent };
}

// Classify many posts, a few at a time. Returns simple counts for logging / the UI.
export async function classifyPosts(posts: PostToClassify[]) {
  const results = await mapWithConcurrency(posts, CONCURRENCY, classifyPost);
  return {
    classified: results.filter((r) => r.ok).length,
    lifeEvents: results.filter((r) => r.ok && r.isLifeEvent).length,
    failed: results.filter((r) => !r.ok).length,
  };
}
