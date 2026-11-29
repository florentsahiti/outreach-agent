// A public post as it comes back from any source, already mapped to our shape.
// Every adapter returns this, so the rest of the app never sees platform-specific data.
export type RawPost = {
  source: string; // adapter name: "bluesky" | "mastodon" | "sample"
  externalId: string; // the post's id on its own platform (unique per source)
  url: string; // public link to open the original post
  authorHandle: string;
  authorName: string | null;
  text: string;
  postedAt: Date;
};

export type SearchOptions = {
  // Max posts to fetch per keyword.
  limit: number;
};

// The contract every data source implements. Adding a source = one new file + register it in index.ts.
// search() should return whatever it managed to fetch, and only throw if it got nothing at all
// (for example, login failed). The registry uses that to decide when to fall back to sample data.
export interface SourceAdapter {
  name: string;
  search(keywords: string[], opts: SearchOptions): Promise<RawPost[]>;
}
