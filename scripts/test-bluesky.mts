// Quick manual check that Bluesky login + search work with the credentials in .env.
// Run: npm run test:bluesky                                  (default keyword)
//      npm run test:bluesky -- "just bought a house" "#newhomeowner"
// It is an .mts file run with tsx's ESM loader because @atproto/api only ships ES modules.
import "dotenv/config";

import { blueskyAdapter } from "../src/lib/sources/bluesky";

async function main() {
  const keywords = process.argv.slice(2);
  if (keywords.length === 0) keywords.push("expecting our first baby");

  console.log(`Searching Bluesky for: ${keywords.map((k) => `"${k}"`).join(", ")}\n`);
  const started = Date.now();
  const posts = await blueskyAdapter.search(keywords, { limit: 10 });

  for (const post of posts) {
    const preview = post.text.replace(/\s+/g, " ").slice(0, 110);
    console.log(`- ${post.postedAt.toISOString().slice(0, 16)}  @${post.authorHandle}`);
    console.log(`  ${preview}${post.text.length > 110 ? "..." : ""}`);
    console.log(`  ${post.url}\n`);
  }
  console.log(`OK: ${posts.length} posts in ${Date.now() - started} ms`);
}

main().catch((error: unknown) => {
  console.error("FAILED:", error instanceof Error ? error.message : error);
  console.error("Check BLUESKY_HANDLE (no @) and BLUESKY_APP_PASSWORD in .env");
  process.exit(1);
});
