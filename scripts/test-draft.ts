// Shows example drafts for the sample posts: classifies each life-event sample ("s" ids), then
// drafts a reply for those that pass, exactly like a search does. Nothing is saved.
// Run: npm run test:draft               (all 18 life-event samples)
//      npm run test:draft -- s01 s07    (only these ids)
import "dotenv/config";

import { classifyText } from "../src/lib/ai/classify";
import { draftText } from "../src/lib/ai/draft";
import { mapWithConcurrency } from "../src/lib/concurrency";
import { MIN_CONFIDENCE } from "../src/lib/leads/constants";
import { SAMPLE_POSTS, toRawPost } from "../src/lib/sources/sample";

async function main() {
  const ids = process.argv.slice(2);
  const posts = SAMPLE_POSTS.filter((p) =>
    ids.length ? ids.includes(p.id) : p.id.startsWith("s"),
  );
  console.log(`Drafting ${posts.length} sample posts with ${process.env.DRAFT_MODEL}...\n`);
  const started = Date.now();

  const results = await mapWithConcurrency(posts, 5, async (post) => {
    const raw = toRawPost(post);
    const classified = await classifyText(raw.text, raw.postedAt);
    if (!classified.ok) return { post, line: `classification failed: ${classified.error}` };

    const c = classified.classification;
    const label = `${c.eventType}${c.sensitive ? " SENSITIVE" : ""}`;
    if (!c.isLifeEvent || c.confidence < MIN_CONFIDENCE) {
      return { post, line: `${label}: not relevant, no draft` };
    }
    const draft = await draftText({
      text: raw.text,
      authorName: raw.authorName,
      eventType: c.eventType,
      sensitive: c.sensitive,
    });
    return {
      post,
      line: `${label}\n  DRAFT: ${draft.ok ? draft.content : `FAILED ${draft.error}`}`,
    };
  });

  for (const { post, line } of results) {
    console.log(`${post.id}  "${post.text.slice(0, 90)}..."\n  ${line}\n`);
  }
  console.log(`Done in ${((Date.now() - started) / 1000).toFixed(1)} s`);
}

main().catch((error: unknown) => {
  console.error("FAILED:", error instanceof Error ? error.message : error);
  process.exit(1);
});
