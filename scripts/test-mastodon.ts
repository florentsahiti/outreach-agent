// Checks the Mastodon adapter: the hashtag + HTML helpers offline, then a real search against the
// public API of MASTODON_INSTANCE (default mastodon.social). No account or key needed. Nothing is saved.
// Run: npm run test:mastodon
import "dotenv/config";

import assert from "node:assert/strict";

import { keywordToHashtag, mastodonAdapter, stripHtml } from "../src/lib/sources/mastodon";

function checkHelpers() {
  assert.equal(keywordToHashtag("#NewHomeowner"), "newhomeowner");
  assert.equal(keywordToHashtag("new baby"), "newbaby");
  assert.equal(keywordToHashtag("first-time dad"), "firsttimedad");
  assert.equal(keywordToHashtag("my mom passed away"), null);
  assert.equal(keywordToHashtag("  #  "), null);

  assert.equal(
    stripHtml(
      '<p>We got the keys!</p><p>So happy &amp; tired<br />&lt;3 <a href="x">#<span>NewHome</span></a></p>',
    ),
    "We got the keys!\n\nSo happy & tired\n<3 #NewHome",
  );
  assert.equal(
    stripHtml(
      '<p><a href="https://x.com"><span class="invisible">https://</span><span>x.com</span></a> &#39;hi&#39;</p>',
    ),
    "x.com 'hi'",
  );
  console.log("helpers: ok");
}

async function main() {
  checkHelpers();

  const keywords = ["#newbaby", "new home", "my mom passed away"];
  console.log(
    `Searching ${process.env.MASTODON_INSTANCE ?? "https://mastodon.social"} for`,
    keywords,
  );
  const started = Date.now();
  const posts = await mastodonAdapter.search(keywords, { limit: 10 });
  console.log(`${posts.length} posts in ${Date.now() - started} ms\n`);

  for (const post of posts.slice(0, 5)) {
    console.log(
      `@${post.authorHandle} (${post.authorName ?? "no name"}) ${post.postedAt.toISOString()}`,
    );
    console.log(`  ${post.url}`);
    console.log(`  "${post.text.replace(/\s+/g, " ").slice(0, 120)}"\n`);
  }
}

main().catch((error: unknown) => {
  console.error("FAILED:", error instanceof Error ? error.message : error);
  process.exit(1);
});
