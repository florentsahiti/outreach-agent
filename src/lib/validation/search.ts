import { z } from "zod";

export const MAX_KEYWORDS = 10;

// "expecting our first, #newhomeowner" -> ["expecting our first", "#newhomeowner"]
// Trims, collapses spaces and drops empty or repeated entries (case-insensitive).
export function parseKeywords(entries: string[]): string[] {
  const seen = new Set<string>();
  const keywords: string[] = [];
  for (const entry of entries.flatMap((e) => e.split(","))) {
    const keyword = entry.trim().replace(/\s+/g, " ");
    if (keyword && !seen.has(keyword.toLowerCase())) {
      seen.add(keyword.toLowerCase());
      keywords.push(keyword);
    }
  }
  return keywords;
}

// isSource is passed in so this file stays free of server-only source code.
export function searchSchema(isSource: (name: string) => boolean) {
  return z.object({
    keywords: z
      .array(
        z
          .string()
          .min(2, "Each keyword needs at least 2 characters")
          .max(80, "Keywords can be at most 80 characters"),
      )
      .min(1, "Add at least one keyword or hashtag")
      .max(MAX_KEYWORDS, `Use at most ${MAX_KEYWORDS} keywords per search`),
    sources: z
      .array(z.string().refine(isSource, "Unknown source"))
      .min(1, "Pick at least one source"),
  });
}
