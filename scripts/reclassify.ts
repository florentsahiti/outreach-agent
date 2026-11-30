// Re-runs the AI classifier on every stored post (or only the failed ones) and updates their
// Analysis. Use it after changing the prompt or the model, to see the effect on real data.
// Run: npm run ai:reclassify               (all posts)
//      npm run ai:reclassify -- --failed   (only posts whose analysis failed or never ran)
import "dotenv/config";

import { classifyPosts } from "../src/lib/ai/classify";
import { db } from "../src/lib/db";

async function main() {
  const onlyFailed = process.argv.includes("--failed");
  const posts = await db.post.findMany({
    where: onlyFailed
      ? { OR: [{ analysis: { is: null } }, { analysis: { is: { failed: true } } }] }
      : undefined,
    select: { id: true, text: true, postedAt: true },
  });

  console.log(`Classifying ${posts.length} posts with ${process.env.CLASSIFY_MODEL}...`);
  const started = Date.now();
  const result = await classifyPosts(posts);
  console.log(
    `Done in ${((Date.now() - started) / 1000).toFixed(1)} s: ` +
      `${result.lifeEvents} life events, ${result.classified - result.lifeEvents} not relevant, ${result.failed} failed`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("FAILED:", error instanceof Error ? error.message : error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
