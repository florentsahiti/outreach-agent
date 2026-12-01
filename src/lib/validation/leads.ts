import { z } from "zod";

import { EventType, LeadStatus } from "@/generated/prisma/enums";

// The /leads filters live in the URL (?status=NEW&event=NEW_BABY&q=...), so a filtered view can be
// bookmarked or shared. URL params are user input: anything invalid is simply ignored.
const optional = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);

const filtersSchema = z.object({
  searchId: optional(z.string().min(1).max(100)),
  status: optional(z.enum(LeadStatus)),
  eventType: optional(z.enum(EventType)),
  source: optional(z.string().min(1).max(50)),
  q: optional(z.string().trim().min(1).max(100)),
  showHidden: z.boolean(),
  // 1-based page number. Anything that isn't a whole number from 1 to 10 000 means page 1.
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});

export type LeadFilters = z.infer<typeof filtersSchema>;

type Params = Record<string, string | string[] | undefined>;

// The status defaults to NEW (what agents work on), except on a search's results, which show
// everything that search found. ?status=all shows every status.
export const ALL_STATUSES = "all";

export function parseLeadFilters(params: Params): LeadFilters {
  const one = (key: string) => (typeof params[key] === "string" ? params[key] : undefined);
  const status = one("status");
  return filtersSchema.parse({
    searchId: one("search"),
    status: status === ALL_STATUSES ? undefined : (status ?? (one("search") ? undefined : "NEW")),
    eventType: one("event"),
    source: one("source"),
    q: one("q"),
    showHidden: one("hidden") === "1",
    page: one("page") ?? 1,
  });
}

export const MAX_MESSAGE_LENGTH = 1000;

export const reviewMessageSchema = z
  .string()
  .trim()
  .min(1, "The message is empty.")
  .max(MAX_MESSAGE_LENGTH, `Keep the message under ${MAX_MESSAGE_LENGTH} characters.`);
