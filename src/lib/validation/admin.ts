import { z } from "zod";

import { ROLES } from "@/lib/roles";

// Input for the admin's team pages. Server actions check these again; the forms are only a
// convenience. The admin plugin doesn't apply the 8-character minimum on createUser, so it
// lives here.

const name = z.string().trim().min(2, "Name must be at least 2 characters").max(80);
const email = z
  .email("Enter a valid email address")
  .max(200)
  .transform((value) => value.toLowerCase());
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters");
const role = z.enum([ROLES.WORKER, ROLES.ADMIN], { error: "Pick a role" });

export const createMemberSchema = z.object({ name, email, password: passwordSchema, role });
export const updateMemberSchema = z.object({ name, email, role });

export type CreateMemberInput = z.infer<typeof createMemberSchema>;
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;

// The period picker on the team dashboard (?period=7d). Anything else means the last 30 days.
export const PERIODS = {
  "7d": { label: "Last 7 days", days: 7 },
  "30d": { label: "Last 30 days", days: 30 },
  all: { label: "All time", days: null },
} as const;

export type Period = keyof typeof PERIODS;

export function parsePeriod(value: unknown): Period {
  return typeof value === "string" && value in PERIODS ? (value as Period) : "30d";
}

// The start of a period, or null for "all time".
export function periodStart(period: Period, now: Date = new Date()): Date | null {
  const { days } = PERIODS[period];
  return days === null ? null : new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}
