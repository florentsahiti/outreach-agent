// Posts the AI classified as a life event with less confidence than this are hidden by default.
export const MIN_CONFIDENCE = 0.6;

// Posts older than this are dropped right after fetching, for every source. A life event from
// months ago is no longer a timely lead (quiet Mastodon hashtags reach back a year or more).
export const MAX_POST_AGE_DAYS = 30;

// How long a search may stay "analyzing" before we assume its background work stopped
// (server restart, time limit) and offer "Retry analysis".
export const STALLED_AFTER_MS = 3 * 60_000;
