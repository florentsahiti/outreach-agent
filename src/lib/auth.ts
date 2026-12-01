import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";

import { db } from "@/lib/db";
import { ROLES } from "@/lib/roles";

// Server-side Better Auth config. Reads BETTER_AUTH_SECRET and BETTER_AUTH_URL from env.
export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // Internal team tool: nobody signs themselves up. Admins create accounts on /admin/team
    // (through the admin plugin, which isn't affected by this switch).
    disableSignUp: true,
  },
  // Don't send anonymous usage data to Better Auth.
  telemetry: { enabled: false },
  plugins: [
    // Adds user.role and user.banned, and the /admin/* endpoints (create, update, ban...).
    // Every endpoint checks that the caller's role is in adminRoles.
    admin({
      defaultRole: ROLES.WORKER,
      adminRoles: [ROLES.ADMIN],
      bannedUserMessage: "This account has been deactivated. Ask your team admin.",
    }),
    // Lets server actions set the session cookie. Must be the last plugin.
    nextCookies(),
  ],
});
