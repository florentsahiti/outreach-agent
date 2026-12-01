// Small display helpers shared by the leads table, the sidebar and the search history.

// "Megan Kowalski" -> "MK", "megkowalski.bsky.social" -> "M". At most two letters.
export function initialsOf(name: string): string {
  const words = name
    .replace(/^@/, "")
    .split(/\s+/)
    .filter((word) => /\p{L}/u.test(word));
  if (words.length === 0) return "?";
  const first = words[0].match(/\p{L}/u)![0];
  const last = words.length > 1 ? words[words.length - 1].match(/\p{L}/u)![0] : "";
  return (first + last).toUpperCase();
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Compact age for tables: "now", "12m", "3h", "5d", then a date ("14 Oct").
// `now` is a parameter so tests (and one render) use a single clock.
export function formatAge(date: Date, now: Date = new Date()): string {
  const diff = Math.max(0, now.getTime() - date.getTime());
  if (diff < MINUTE) return "now";
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}m`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}h`;
  if (diff < 30 * DAY) return `${Math.floor(diff / DAY)}d`;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

// "12m ago", or the date alone when it's too old for "ago" to read well.
export function formatAgo(date: Date, now: Date = new Date()): string {
  const age = formatAge(date, now);
  if (age === "now") return "just now";
  return /^\d+[mhd]$/.test(age) ? `${age} ago` : age;
}

export function pluralize(count: number, word: string, plural = `${word}s`): string {
  return `${count} ${count === 1 ? word : plural}`;
}
