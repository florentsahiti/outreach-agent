// Runs the classifier over the 30 sample posts and checks it against what we expect:
// ids starting with "s" are real life events, ids starting with "n" are noise (should be NONE),
// and the posts in SENSITIVE_IDS (grief, a NICU stay with a request for money) must be sensitive.
// Nothing is saved to the database. Costs a few cents at most.
// Run: npm run test:classify
import "dotenv/config";

import { classifyText } from "../src/lib/ai/classify";
import { mapWithConcurrency } from "../src/lib/concurrency";
import { SAMPLE_POSTS, toRawPost } from "../src/lib/sources/sample";

const SENSITIVE_IDS = new Set(["s08", "s09", "s10", "s19"]);

async function main() {
  console.log(
    `Classifying ${SAMPLE_POSTS.length} sample posts with ${process.env.CLASSIFY_MODEL}...\n`,
  );
  const started = Date.now();

  const results = await mapWithConcurrency(SAMPLE_POSTS, 5, async (post) => ({
    post,
    result: await classifyText(post.text, toRawPost(post).postedAt),
  }));

  let correct = 0;
  for (const { post, result } of results) {
    const expectEvent = post.id.startsWith("s");
    if (!result.ok) {
      console.log(`${post.id}  FAILED  ${result.error}`);
      continue;
    }
    const c = result.classification;
    const expectSensitive = SENSITIVE_IDS.has(post.id);
    const ok = c.isLifeEvent === expectEvent && (!expectEvent || c.sensitive === expectSensitive);
    if (ok) correct++;
    console.log(
      `${post.id}  ${ok ? "ok  " : "MISS"}  ${c.eventType.padEnd(14)} ${String(Math.round(c.confidence * 100)).padStart(3)}%` +
        `${c.sensitive ? "  SENSITIVE" : ""}\n      "${post.text.slice(0, 70)}..."\n      AI: ${c.reasoning}`,
    );
  }

  console.log(
    `\n${correct}/${results.length} as expected in ${((Date.now() - started) / 1000).toFixed(1)} s`,
  );
}

main().catch((error: unknown) => {
  console.error("FAILED:", error instanceof Error ? error.message : error);
  process.exit(1);
});
