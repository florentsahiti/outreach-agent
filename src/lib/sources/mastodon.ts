import { z } from "zod";

import type { RawPost, SourceAdapter } from "./types";

// Mastodon's official public API: hashtag timelines (GET /api/v1/timelines/tag/:hashtag).
// No account or key needed. We don't use /api/v2/search: full-text search of posts needs a login
// and only covers people who opted in, so hashtags are the public, documented way in.
// The instance comes from env, so the team can point it at any Mastodon server.
const DEFAULT_INSTANCE = "https://mastodon.social";
const MAX_PER_REQUEST = 40; // API limit for tag timelines
const MAX_HASHTAG_WORDS = 3; // "new baby" -> #newbaby makes sense; long sentences don't
const TIMEOUT_MS = 10_000;

function instanceUrl() {
  return (process.env.MASTODON_INSTANCE || DEFAULT_INSTANCE).replace(/\/+$/, "");
}

// Keywords -> hashtags, where it makes sense:
//   "#NewHomeowner"      -> "newhomeowner"
//   "new baby"           -> "newbaby"   (short phrases are commonly used as hashtags)
//   "my mom passed away" -> skipped     (no one tags that; would just return nothing)
export function keywordToHashtag(keyword: string): string | null {
  const words = keyword
    .replace(/^#/, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}_]+/u) // split on anything that isn't a letter, digit or _
    .filter(Boolean);
  if (words.length === 0 || words.length > MAX_HASHTAG_WORDS) return null;
  return words.join("");
}

// Mastodon post content is HTML (<p>, <br>, links). We store plain text, so the AI and the UI
// see what a person reads. Mastodon already sanitizes it, and React renders our text as text,
// so this is about readability, not security. No library needed for this small, known format.
export function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>\s*<p>/gi, "\n\n")
    .replace(/<span class="invisible">[^<]*<\/span>/gi, "") // hidden "https://" parts of links
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&") // last, so "&amp;lt;" becomes "&lt;", not "<"
    .trim();
}

// Only the fields we use. Data from the network is checked, never trusted.
const statusSchema = z.object({
  uri: z.string(), // global ActivityPub id: the same post has the same uri on every server
  url: z.string().nullable(),
  created_at: z.string(),
  content: z.string(),
  visibility: z.string(),
  language: z.string().nullable(),
  reblog: z.unknown().nullable(),
  account: z.object({
    acct: z.string(), // "alice" for local accounts, "alice@other.server" for remote ones
    display_name: z.string(),
    url: z.string(),
  }),
});

type Status = z.infer<typeof statusSchema>;

export function mapStatus(status: Status, instanceHost: string): RawPost | null {
  if (status.visibility !== "public" || status.reblog) return null; // only original public posts
  if (status.language && status.language !== "en") return null; // same as Bluesky's lang filter
  const text = stripHtml(status.content);
  if (text === "") return null;

  const acct = status.account.acct.includes("@")
    ? status.account.acct
    : `${status.account.acct}@${instanceHost}`;
  const postedAt = new Date(status.created_at);
  if (Number.isNaN(postedAt.getTime())) return null;

  return {
    source: "mastodon",
    externalId: status.uri,
    url: status.url ?? status.uri,
    authorHandle: acct,
    authorName: status.account.display_name.trim() || null,
    text,
    postedAt,
  };
}

async function fetchHashtag(base: string, hashtag: string, limit: number): Promise<Status[]> {
  const url = `${base}/api/v1/timelines/tag/${encodeURIComponent(hashtag)}?limit=${limit}`;
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "OutreachAgent/1.0" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for #${hashtag}`);
  }
  // Check each post on its own: one odd post shouldn't throw away the rest.
  const body: unknown = await response.json();
  if (!Array.isArray(body)) throw new Error(`Unexpected response for #${hashtag}`);
  return body.flatMap((item) => {
    const parsed = statusSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

export const mastodonAdapter: SourceAdapter = {
  name: "mastodon",

  async search(keywords, { limit }) {
    const base = instanceUrl();
    const host = new URL(base).host;
    const hashtags = [...new Set(keywords.map(keywordToHashtag).filter((tag) => tag !== null))];
    if (hashtags.length === 0) return []; // nothing hashtag-shaped to search: not an error

    const posts = new Map<string, RawPost>(); // keyed by uri: a post with two of our tags counts once
    let failures = 0;
    for (const hashtag of hashtags) {
      try {
        const statuses = await fetchHashtag(base, hashtag, Math.min(limit, MAX_PER_REQUEST));
        for (const status of statuses) {
          const post = mapStatus(status, host);
          if (post) posts.set(post.externalId, post);
        }
      } catch (error) {
        failures++;
        console.warn(
          `[mastodon] #${hashtag} failed:`,
          error instanceof Error ? error.message : error,
        );
      }
    }

    // Same contract as Bluesky: only throw when we got nothing and something went wrong.
    if (failures === hashtags.length) {
      throw new Error("Mastodon search failed for every hashtag");
    }
    return [...posts.values()];
  },
};
