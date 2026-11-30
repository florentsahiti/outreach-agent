// Writes a first draft for every stored post that passed classification but has no draft yet
// (for example posts found before drafting existed, or whose drafting failed).
// Run: npm run ai:draft
import "dotenv/config";

import { draftPosts } from "../src/lib/ai/draft";
import { db } from "../src/lib/db";
import { relevantWhere } from "../src/lib/leads/queries";

async function main() {
  const posts = await db.post.findMany({
    where: { ...relevantWhere, drafts: { none: {} } },
    select: { id: true },
  });

  console.log(`Drafting ${posts.length} posts with ${process.env.DRAFT_MODEL}...`);
  const started = Date.now();
  const result = await draftPosts(posts.map((p) => p.id));
  console.log(
    `Done in ${((Date.now() - started) / 1000).toFixed(1)} s: ${result.drafted} drafted, ${result.failed} failed`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("FAILED:", error instanceof Error ? error.message : error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
