import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";

import { db } from "@/lib/db";

// Server-side Better Auth config. Reads BETTER_AUTH_SECRET and BETTER_AUTH_URL from env.
export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // Internal team tool: no email verification flow, so log the user in right after sign-up.
    autoSignIn: true,
  },
  // Don't send anonymous usage data to Better Auth.
  telemetry: { enabled: false },
  // Lets server actions set the session cookie. Must be the last plugin.
  plugins: [nextCookies()],
});
