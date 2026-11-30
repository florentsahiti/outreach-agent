import { blueskyAdapter } from "./bluesky";
import { mastodonAdapter } from "./mastodon";
import { sampleAdapter } from "./sample";
import type { RawPost, SearchOptions, SourceAdapter } from "./types";

// Every available source. To add one: create its adapter file and add it here.
const ADAPTERS: Record<string, SourceAdapter> = {
  [blueskyAdapter.name]: blueskyAdapter,
  [mastodonAdapter.name]: mastodonAdapter,
  [sampleAdapter.name]: sampleAdapter,
};

// Sources a user can pick on the search page. "sample" is not listed: it's the fallback.
export const SELECTABLE_SOURCES = [
  { name: "bluesky", label: "Bluesky" },
  { name: "mastodon", label: "Mastodon" },
];

export function isSelectableSource(name: string) {
  return SELECTABLE_SOURCES.some((source) => source.name === name);
}

export function getAdapters(names: string[]): SourceAdapter[] {
  return names.map((name) => {
    const adapter = ADAPTERS[name];
    if (!adapter) throw new Error(`Unknown source: ${name}`);
    return adapter;
  });
}

export function isDemoMode() {
  return process.env.DEMO_MODE === "true";
}

export type SourceError = { source: string; message: string };

export type FetchResult = {
  posts: RawPost[];
  // true when the posts are fictional sample data, so the UI can show a banner
  usedSample: boolean;
  // sources that failed (the search still succeeds if at least one worked)
  errors: SourceError[];
};

// Runs the chosen sources in parallel. Falls back to sample data when DEMO_MODE=true
// or when every real source failed, so a search never crashes the app.
export async function fetchFromSources(
  sourceNames: string[],
  keywords: string[],
  opts: SearchOptions,
): Promise<FetchResult> {
  if (isDemoMode()) {
    return { posts: await sampleAdapter.search(keywords, opts), usedSample: true, errors: [] };
  }

  const adapters = getAdapters(sourceNames);
  // allSettled (not all): one failing source must not throw away the others' results.
  const results = await Promise.allSettled(adapters.map((a) => a.search(keywords, opts)));

  const posts: RawPost[] = [];
  const errors: SourceError[] = [];
  results.forEach((result, i) => {
    if (result.status === "fulfilled") {
      posts.push(...result.value);
    } else {
      const message =
        result.reason instanceof Error ? result.reason.message : String(result.reason);
      console.warn(`[sources] ${adapters[i].name} failed: ${message}`);
      errors.push({ source: adapters[i].name, message });
    }
  });

  if (errors.length === adapters.length) {
    console.warn("[sources] every source failed, using sample data");
    return { posts: await sampleAdapter.search(keywords, opts), usedSample: true, errors };
  }

  return { posts, usedSample: adapters.every((a) => a.name === "sample"), errors };
}
