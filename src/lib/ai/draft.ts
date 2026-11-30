import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";

import { getModel, openai } from "@/lib/ai/client";
import { buildDraftMessage, DRAFT_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import { mapWithConcurrency } from "@/lib/concurrency";
import { db } from "@/lib/db";
import { relevantWhere } from "@/lib/leads/queries";

// Structured output with one field: the reply text only, never a "Sure, here's a reply:" preamble.
export const draftSchema = z.object({
  message: z.string().min(1).max(1000),
});

const CONCURRENCY = 5; // drafts use the bigger model, so fewer at a time than classification

// Safety net for rule 6 of the prompt: a reply to a grieving person must never pitch anything.
// If the model slips anyway, we throw the draft away instead of showing it to the team.
// \b = whole words only, so "recovering" doesn't match "cover" (it used to, and wrongly discarded
// get-well wishes). Plain "cover" is left out: "cover the costs" isn't a sales pitch.
const SALES_WORDS =
  /\b(insur\w*|polic(y|ies)|coverage|premiums?|financ\w*|protect\w*|plan(ning)? ahead)\b/i;

type DraftInput = Parameters<typeof buildDraftMessage>[0];

type DraftResult = { ok: true; model: string; content: string } | { ok: false; error: string };

// One AI call for one post. Never throws: every failure comes back as { ok: false }.
export async function draftText(input: DraftInput): Promise<DraftResult> {
  const model = getModel("DRAFT_MODEL");
  try {
    const response = await openai.responses.parse({
      model,
      instructions: DRAFT_SYSTEM_PROMPT,
      input: buildDraftMessage(input),
      text: { format: zodTextFormat(draftSchema, "draft") },
      reasoning: { effort: "low" },
      max_output_tokens: 2000,
    });

    if (!response.output_parsed) {
      const reason = response.incomplete_details?.reason ?? response.status;
      return { ok: false, error: `No valid JSON (${reason})` };
    }
    const content = response.output_parsed.message.trim();
    const salesWord = input.sensitive ? SALES_WORDS.exec(content)?.[0] : undefined;
    if (salesWord) {
      return { ok: false, error: `Draft for a sensitive post used "${salesWord}"; discarded` };
    }
    return { ok: true, model, content };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

// Draft a reply for one stored post and save it as a NEW Draft row. Older drafts are kept,
// so "Regenerate" builds a history instead of overwriting. Only relevant posts get a draft.
export async function draftPost(postId: string) {
  const post = await db.post.findFirst({
    where: { id: postId, ...relevantWhere },
    select: {
      text: true,
      authorName: true,
      analysis: { select: { eventType: true, sensitive: true } },
    },
  });
  if (!post?.analysis) {
    return { ok: false as const, error: "Post not found, or it didn't pass classification" };
  }

  const result = await draftText({
    text: post.text,
    authorName: post.authorName,
    eventType: post.analysis.eventType,
    sensitive: post.analysis.sensitive,
  });
  if (!result.ok) {
    console.warn(`[draft] post ${postId} failed: ${result.error}`);
    return result;
  }

  const draft = await db.draft.create({
    data: { postId, content: result.content, model: result.model },
  });
  return { ok: true as const, draftId: draft.id };
}

// Draft many posts, a few at a time. Returns simple counts for logging.
export async function draftPosts(postIds: string[]) {
  const results = await mapWithConcurrency(postIds, CONCURRENCY, draftPost);
  return {
    drafted: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok).length,
  };
}
